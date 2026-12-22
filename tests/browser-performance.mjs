import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';

// These numbers compare identical CI SwiftShader scenes. They are not
// representative of a player's GPU FPS; draw calls/triangles are objective.
mkdirSync('artifacts',{recursive:true});
const browser=await chromium.launch({headless:true,args:[
  '--no-sandbox','--disable-dev-shm-usage','--enable-webgl',
  '--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'
]});
const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1});
const errors=[];
page.on('pageerror',e=>errors.push(String(e?.stack??e)));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
await page.route('**/src/main.js',async route=>{
  const response=await route.fetch(),source=await response.text();
  const token='    new Game();';
  if(!source.includes(token))throw Error('Missing QA hook');
  await route.fulfill({response,body:source.replace(token,'    window.__brumariaPerfGame=new Game();')});
});
const url=process.env.BRUMARIA_TEST_URL??'http://127.0.0.1:8765/';
const reports=[];
async function measure(name){
  await page.waitForTimeout(500);
  const result=await page.evaluate(async()=>{
    const game=window.__brumariaPerfGame,frames=[];
    let last=0;
    for(let i=0;i<100;i++){
      const t=await new Promise(resolve=>requestAnimationFrame(resolve));
      if(last)frames.push((t-last)/1000);
      last=t;
    }
    const sorted=frames.slice().sort((a,b)=>a-b);
    const avg=frames.reduce((a,b)=>a+b,0)/frames.length;
    const info=game.renderer.info,canvas=game.renderer.domElement;
    return {tier:game.graphics.tier,fps:Math.round(1/avg*10)/10,
      p95ms:Math.round(sorted[Math.floor(sorted.length*.95)]*10000)/10,
      drawCalls:info.render.calls,triangles:info.render.triangles,
      geometries:info.memory.geometries,textures:info.memory.textures,
      pixelWidth:canvas.width,pixelHeight:canvas.height,
      islandCount:game.world.visibleIslandCount,
      sceneChildren:game.scene.children.length};
  });
  assert.ok(result.drawCalls>0&&result.triangles>0,'Invalid render stats: '+JSON.stringify(result));
  if(errors.length||await page.locator('#fatal').isVisible())throw Error('Browser crashed: '+errors.join(' '));
  reports.push({scene:name,...result});
  await page.screenshot({path:'artifacts/perf-'+name+'.png'});
  console.log('PERF_JSON '+JSON.stringify({scene:name,...result}));
}
try{
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForFunction(()=>!!window.__brumariaPerfGame,null,{timeout:45000});
  await page.locator('#start-btn').click();
  await page.evaluate(()=>{
    const g=window.__brumariaPerfGame;
    g.graphics.mode='balanced';g.graphics.tier='balanced';
    g.graphics.apply();g.applySceneQuality();
  });
  // Exclude the loading overlay and the first shader compilation from FPS.
  await page.waitForFunction(()=>window.__brumariaPerfGame.started,null,{timeout:90000});
  const rigBatches=await page.evaluate(()=>{
    const g=window.__brumariaPerfGame;
    const dragon=g.dragon,creatures=g.wildDragons.creatures;
    if(dragon.rigidBatchedParts<30)throw Error('Main dragon did not batch static details: '+dragon.rigidBatchedParts);
    if(!creatures.length||creatures.some(c=>c.rigidBatchedParts<7))
      throw Error('Wild dragon decoration batching missing');
    for(const pivot of [dragon.headPivot,dragon.jawPivot,dragon.neckCrest,...dragon.tail,
      ...dragon.wings.flatMap(w=>[w.wing,w.elbow,w.tip]),
      ...dragon.forelegs.flatMap(f=>[f.shoulder,f.wrist])])
      if(!pivot?.isGroup)throw Error('Articulated rig pivot was modified');
    if(dragon.pupils.length!==2||dragon.brows.length!==2||dragon.eyeBlink.length!==2)
      throw Error('Facial rig lost animated parts');
    const counts=creatures.map(c=>({
      species:c.spec.id,merged:c.rigidBatchedParts,
      eyes:c.eyes.length,ears:c.ears.length,wings:c.wings.length}));
    for(const c of counts)if(c.eyes!==2||c.ears!==2||c.wings!==2)
      throw Error('Wild animated facial rig broken: '+JSON.stringify(c));
    return {main:dragon.rigidBatchedParts,wild:counts};
  });
  console.log('DRAGON_BATCH '+JSON.stringify(rigBatches));
  await measure('village');
  const budget=await page.evaluate(()=>{
    const g=window.__brumariaPerfGame,{world:w,renderer:r}=g;
    const islands=w.terrainMeshes,indices=new Set(islands.map(e=>e.mesh.geometry.index));
    const near=islands[0].mesh.geometry.drawRange.count;
    const far=islands.filter(e=>e.mesh.geometry.drawRange.count<near).length;
    const original=r.renderBufferDirect;
    let shadow=0,full=0,actors=0;
    // Renderer.info resets after the depth pass. Measure the submitted ranges
    // directly for this single frame, then restore the renderer.
    try{
      r.renderBufferDirect=function(camera,scene,geometry,material,mesh,group){
        if(material.isMeshDepthMaterial&&mesh.isSkinnedMesh){
          const {start,count}=geometry.drawRange;
          if(start>0){shadow+=count/3;full+=start/3;actors++;}
        }
        return original.call(this,camera,scene,geometry,material,mesh,group);
      };
      w.sun.shadow.needsUpdate=true;
      r.render(g.scene,g.camera);
    }finally{r.renderBufferDirect=original;}
    g.scene.traverse(mesh=>{
      if(mesh.isSkinnedMesh&&mesh.geometry.drawRange.start!==0)
        throw Error('O passe de sombra alterou o modelo visível');
    });
    return {actors,shadow,full,far,buffers:indices.size,clouds:w.cloudMesh.count};
  });
  assert.equal(budget.buffers,1);
  assert.ok(budget.far>0&&budget.clouds>0&&budget.clouds<125);
  assert.ok(budget.actors>0&&budget.shadow>0&&budget.shadow<budget.full*.6,JSON.stringify(budget));
  console.log('RENDER_BUDGET '+JSON.stringify(budget));
  const batching=await page.evaluate(()=>{
    const g=window.__brumariaPerfGame,birds=g.world.birdMesh;
    // v1.5.6 passou a 14/28/42 aves por nível; a cena é medida em EQUILIBRADO.
    if(!birds?.isInstancedMesh||birds.count<1||birds.count>28||g.world.birds.length<28)
      throw Error('Seabird instances missing');
    const before=new birds.matrixWorld.constructor(),after=before.clone();
    birds.getMatrixAt(0,before);
    g.world.updateSeabirds(g.elapsed+2.5);
    birds.getMatrixAt(0,after);
    if(before.equals(after))throw Error('Bird flight did not animate');
    g.renderer.render(g.scene,g.camera);
    const withBirds=g.renderer.info.render.calls;
    birds.visible=false;g.renderer.render(g.scene,g.camera);
    const withoutBirds=g.renderer.info.render.calls;
    birds.visible=true;
    if(withBirds-withoutBirds!==1)throw Error('Birds cost '+(withBirds-withoutBirds)+' draws instead of one');
    return {instances:birds.count,drawCalls:withBirds-withoutBirds};
  });
  console.log('BIRD_BATCH '+JSON.stringify(batching));
  await page.evaluate(()=>{
    const g=window.__brumariaPerfGame;
    g.dragon.mount();g.hero.setMounted(true);g.dragon.airborne=true;
    g.dragon.group.position.set(-129,39,148);
    g.dragon.speed=0;g.updateCamera(.2);g.world.updateDetail(g.camera.position,.5);
  });
  await measure('wild-dragons');
  await page.evaluate(async()=>{
    const g=window.__brumariaPerfGame;
    g.missions.stage=3;g.missions.refreshVisible();
    g.dragon.mount();g.hero.setMounted(true);g.dragon.airborne=true;
    g.dragon.group.position.set(632,44,-192.5);
    await g.updateExpedition(.05);
    if(!g.inMountain)throw Error('O teste de desempenho não atravessou o portal');
    g.expedition.boatHealth=[0,0,0];g.expedition.phase='boss';g.mountain.refresh();
    g.dragon.group.position.set(1100,82,105);g.dragon.speed=0;
    g.updateCamera(.2);g.world.updateDetail(g.camera.position,.5);
  });
  await measure('mountain-boss');
  // Isolate gate cost from weather, terrain LOD and camera movement. Run last
  // so no simulated finishes or resource uploads can affect the three samples.
  const cup=await page.evaluate(async()=>{
    const THREE=await import('three');
    const {Training,CIRCUITS}=await import('./src/systems/Training.js');
    const g=window.__brumariaPerfGame,r=g.renderer,scene=new THREE.Scene();
    const camera=new THREE.PerspectiveCamera(60,16/9,.1,200);
    const dragon={riding:true,airborne:true,speed:25,group:{position:new THREE.Vector3()}};
    const wins=[],t=new Training(scene,null,id=>wins.push(id));
    r.render(scene,camera);
    const textures=r.info.memory.textures;
    let draws=0,passed=0;
    for(const [id,def] of Object.entries(CIRCUITS)){
      t.update(26,0,dragon);
      if(!t.start(id).ok)throw Error('Locked '+id);
      for(const [x,y,z] of def.checkpoints){
        if(!t.waypoint?.equals(dragon.group.position.set(x,y,z)))throw Error('Wrong target '+id);
        if(def.gold&&y-g.world.heightAt(x,z)<7.5)throw Error('Low clearance '+[id,x,y,z]);
        if(t.progress===0){
          camera.position.set(x,y,z+25);camera.lookAt(t.waypoint);
          r.render(scene,camera);
          if(r.info.render.calls!==1)throw Error('Gate draws '+r.info.render.calls);
          draws=r.info.render.calls;
        }
        t.update(1,0,dragon);passed++;
      }
      if(t.active||t.waypoint||t.gate.visible)throw Error('Gate still active');
    }
    r.render(scene,camera);
    if(r.info.render.calls!==0||scene.children.length!==1)throw Error('Extra scene nodes');
    const addedTextures=r.info.memory.textures-textures;
    const restored=new Training(new THREE.Scene(),null,null,t.best);
    if(JSON.stringify(restored.best)!==JSON.stringify(t.best))throw Error('Lost records');
    const identity=t.gate;
    t.update(26,0,dragon);t.start('tide');
    dragon.group.position.copy(t.waypoint);dragon.speed=1;t.update(.1,0,dragon);
    if(t.progress!==0)throw Error('Ignored minimum speed');
    dragon.speed=25;dragon.airborne=false;t.update(.1,0,dragon);
    if(t.progress!==0)throw Error('Accepted grounded rider');
    dragon.airborne=true;
    for(const _ of CIRCUITS.tide.checkpoints){dragon.group.position.copy(t.waypoint);t.update(2,0,dragon);}
    if(t.best.tide!==8000||t.gate!==identity)throw Error('Lost best or rebuilt gate');
    wins.pop();
    t.update(26,0,dragon);t.start('grand');t.update(331,0,dragon);
    if(t.active||t.gate.visible||wins.length!==7)throw Error('Timeout awarded a win');
    t.gate.geometry.dispose();t.gate.material.dispose();
    return {wins,passed,draws,addedTextures,records:t.best};
  });
  assert.equal(cup.wins.length,7);
  assert.equal(cup.passed,52);
  assert.equal(cup.addedTextures,0);
  assert.deepEqual(cup.records,{tide:8000,wind:9000,grand:12000});
  console.log('CUP_BUDGET '+JSON.stringify(cup));
  const stable=await page.evaluate(async()=>{
    const g=window.__brumariaPerfGame,t=g.training,d=g.dragon;
    await g.resetPosition();
    d.mount();g.hero.setMounted(true);
    const start=g.progression.points;
    const button=id=>document.getElementById('train-'+id);
    for(const id of ['start','tide','wind','grand']){
      d.group.position.set(0,25,0);d.airborne=false;
      t.update(26,0,d);
      // The stable intentionally skips DOM updates while closed.
      g.ui.stable.classList.remove('hidden');g.ui.renderStable(g);
      if(id==='start'&&!button('tide').disabled)throw Error('Cup unlocked early');
      if(id!=='grand'&&!button('grand').disabled)throw Error('Final unlocked early');
      button(id).click();
      if(!t.active||t.mode!==(id==='start'?'basic':id))throw Error('Could not enter '+id);
      d.airborne=true;d.speed=30;
      for(const p of t.definition.checkpoints){
        d.group.position.fromArray(p);t.update(1,0,d);
      }
    }
    g.ui.stable.classList.remove('hidden');g.ui.renderStable(g);
    return {points:g.progression.points-start,records:g.saveSystem.read().cup,
      total:document.getElementById('cup-total').textContent};
  });
  assert.deepEqual(stable,{points:13,records:cup.records,total:'3 / 3'});
  console.log('CUP_STABLE '+JSON.stringify(stable));
  writeFileSync('artifacts/perf-metrics.json',JSON.stringify({environment:'GitHub Actions Ubuntu, headless Chromium with SwiftShader',results:reports},null,2));
}finally{await browser.close();}
