import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
mkdirSync('artifacts',{recursive:true});
const browser=await chromium.launch({headless:true,args:[
 '--no-sandbox','--disable-dev-shm-usage','--enable-webgl',
 '--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'
]});
const page=await browser.newPage({viewport:{width:1280,height:720}});
const errors=[];
page.on('pageerror',error=>errors.push(String(error)));
await page.route('**/src/main.js',async route=>{
 const response=await route.fetch(),source=await response.text();
 assert.ok(source.includes('    new Game();'));
 await route.fulfill({response,body:source.replace('    new Game();','    window.__islandScaleQA=new Game();')});
});
try{
 await page.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded',timeout:60000});
 await page.waitForFunction(()=>Boolean(window.__islandScaleQA),null,{timeout:45000});
 await page.locator('#start-btn').click();
 await page.locator('#start-screen').waitFor({state:'hidden',timeout:90000});
 const coastView=await page.evaluate(()=>{
   const game=window.__islandScaleQA,{world,coastalView:view,camera,scene,renderer}=game;
   const {water}=world,index=water.geometry.index,save=camera.clone();
   const show=(pos,aim)=>{
     camera.position.set(...pos);camera.lookAt(...aim);
     renderer.render(scene,camera);
     if(view.hidden.length||!water.visible)throw Error('A câmera alterou a visibilidade permanente');
     return {sectors:view.ocean.active,hidden:view.occluded,version:index.version};
   };
   try{
     const sea=show([0,41,69],[0,18,138]);
     const triangles=water.geometry.drawRange.count/3;
     const repeat=show([0,41,69],[0,18,138]);
     if(!triangles||triangles>=view.ocean.total||repeat.version!==sea.version)
       throw Error('Orçamento do oceano ou reenvio com câmera parada');
     const village=show([0,12,-128],[0,18,0]);
     if(!village.hidden)throw Error('Relevo não encobriu a costa oposta');
     const sky=show([0,22,100],[0,120,80]);
     if(sky.sectors||show([0,41,69],[0,18,138]).sectors!==sea.sectors||water.geometry.index!==index)
       throw Error('Falha ao recuperar o horizonte');
     return {triangles,hidden:village.hidden};
   }finally{
     camera.copy(save);renderer.render(scene,camera);
   }
 });
 console.log('COASTAL_VIEW_PASS',coastView);
 const result=await page.evaluate(async()=>{
  const game=window.__islandScaleQA;
  const {ISLANDS}=await import('./src/world/config.js');
  const {ORIGINAL_ISLAND_CENTERS}=await import('./src/world/IslandLayout.js');
  const {portPoint}=await import('./src/world/HarborRoutes.js');
  const {moveWithCollisions,obstacleBlocks}=await import('./src/utils/collision.js');
  const w=game.world;
  const groundAt=(x,z)=>w.groundHeightAt(x,z,.52);
  // Exercise the real walker, boat physics, interaction key and save path.
  const {GROTTOES}=await import('./src/systems/CoastalTravel.js');
  const coast=game.coast,h=game.hero;
  const before=h.group.position.clone(),oldYaw=h.group.rotation.y;
  const rooms=[],launches=[];
  const tap=()=>{game.input.justPressed.add('e');game.frame();};
  for(const door of coast.doors){
    const {x,z}=door;
    h.group.position.set(x,groundAt(x,z+1.8),z+1.8);
    const origin=h.group.position.clone();
    tap();
    if(!coast.room||h.group.parent!==coast.room.scene)throw Error('House entry failed');
    rooms.push(coast.room.spec.name);
    game.input.down.add('w');
    for(let j=0;j<18;j++)h.update(.02,game.input,game.elapsed);
    game.input.down.clear();
    if(h.group.position.z>=1)throw Error('Cannot move indoors');
    tap();
    if(coast.room||h.group.parent!==game.scene||h.group.position.distanceTo(origin)>.15)throw Error('House exit failed');
  }
  const points=game.progression.points;
  for(const boat of w.harbor.launches){
    const {x,z}=boat.spec.board;
    h.group.position.set(x,groundAt(x,z),z);
    tap();
    if(coast.boat!==boat)throw Error('Boarding failed');
    game.input.down.add('w');
    for(let k=0;k<60;k++)coast.sail(.025);
    if(boat.pose.speed<12)throw Error('Boat stuck');
    for(const c of GROTTOES){
      Object.assign(boat.pose,{x:c.x,z:c.z+34*c.sign,speed:0,yaw:c.sign>0?Math.PI:0});
      game.input.down.add('w');
      for(let k=0;k<120;k++){coast.sail(.02);coast.discover();}
      game.input.down.clear();
      const depth=(boat.pose.z-c.z)*c.sign;
      if(depth<1||depth>8||!coast.found.has(c.id))throw Error('Invalid cave approach '+c.id);
      game.input.down.add('s');
      for(let k=0;k<200;k++)coast.sail(.02);
      game.input.down.clear();
      if((boat.pose.z-c.z)*c.sign<30)throw Error('Could not reverse out');
    }
    game.saveGame(true);
    const state=game.saveSystem.read();
    if(state.grottoes.length!==2||Math.hypot(state.player.heroX-x,state.player.heroZ-z)>.1)
      throw Error('Unsafe boat save');
    tap();
    if(coast.boat||Math.hypot(h.group.position.x-x,h.group.position.z-z)>.1)throw Error('Dock return failed');
    launches.push(boat.spec.name);
  }
  if(game.progression.points!==points+2)throw Error('Duplicate or missing cave reward');
  h.group.position.copy(before);h.group.rotation.y=oldYaw;
  let current=portPoint(0,30);
  for(const [u,v] of [[0,127],[-28,127],[-28,142]]){
    const end=portPoint(u,v);
    const steps=Math.ceil(Math.hypot(end.x-current.x,end.z-current.z)/.3);
    for(let j=steps;j>0;j--){
      const h=groundAt(current.x,current.z);
      current=moveWithCollisions(current,{x:(end.x-current.x)/j,z:(end.z-current.z)/j},
        .52,w.obstacleGrid,(x,z)=>w.walkable(x,z),o=>obstacleBlocks(o,h+1.1,1.1),{groundAt,maxStepUp:1.1});
    }
    if(Math.hypot(current.x-end.x,current.z-end.z)>.1)throw Error('Blocked dock '+u+' / '+v);
  }
  const boats=w.harbor.boats,starts=boats.map(b=>b.root.position.clone());
  w.update(.016,game.elapsed+4);
  const moving=boats.length===3&&boats.every((b,i)=>b.root.position.distanceTo(starts[i])>3&&
    w.obstacleGrid.queryCircle(b.pose.x,b.pose.z,1).includes(b.mast));
  const falls=w.seaFalls.map(f=>f.streams);
  const visits=[];
  for(const island of ISLANDS.filter(i=>i.falls)){
    const {x,z}=island;
    if(!w.walkable(x,z)||w.clearanceAt(x,z,2)>groundAt(x,z)+1)throw Error('Unsafe clearing '+island.name);
    const p={x,z,y:groundAt(x,z)+(island.falls>0?14:2.58)};
    w.updateDetail(p,.6);w.update(.016,game.elapsed+5);
    const fall=w.seaFalls.find(f=>f.root.position.x===x);
    if(!fall.root.visible||!fall.spray.visible||!fall.veil.geometry.attributes.uv.count)throw Error('Missing falls');
    const mark=game.landmarks.tryDiscover(p,game.discovery);
    const task=game.islandActivities.tryComplete(p,{mounted:true,airborne:island.falls>0,speed:island.falls>0?20:0,ground:groundAt(x,z)});
    if(!mark||!task?.ok)throw Error('Missing discovery or activity');
    visits.push(mark.id);
  }
  const coastline=ISLANDS.slice(0,7).map(island=>{
   const base=ORIGINAL_ISLAND_CENTERS[island.name];
   const shell=[];
   for(let k=0;k<32;k++){
    const angle=k*Math.PI/16;
    // Sample just beyond the old walkable limit (92% radius).
    // Very low atolls are steep and their outer lip is not walkable.
    const x=island.x+Math.cos(angle)*base.r*.925;
    const z=island.z+Math.sin(angle)*base.r*.925;
    if(game.world.walkable(x,z))shell.push([x,z]);
   }
   return {name:island.name,radius:island.r,oldRadius:base.r,expandedLand:shell.length};
  });
  const atol=ISLANDS[4],ash=ISLANDS[6];
  const between={x:(atol.x+ash.x)/2,z:(atol.z+ash.z)/2};
  const emptySea=!game.world.walkable(between.x,between.z);
  game.dragon.group.position.set(ash.x,game.world.heightAt(ash.x,ash.z)+18,ash.z);
  game.dragon.airborne=true;
  game.saveGame(true);
  const saved=game.saveSystem.read();
  return {rooms,launches,visits,falls,moving,completed:saved.islandActivities.completed.slice(7),coastline,emptySea,newLayout:saved?.layoutVersion,saveX:saved?.player?.x,expectedX:ash.x,
   mountainSafe:ash.x+ash.r<650,renderer:!!game.renderer,started:game.started};
 });
 assert.equal(result.rooms.length,4);
 assert.deepEqual(result.launches,['Gaivota','Faísca']);
 assert.deepEqual(result.visits,['veu-azul','conchas']);
 assert.deepEqual(result.falls,[2,1]);
 assert.equal(result.moving,true);
 assert.deepEqual(result.completed,[true,true]);
 assert.ok(result.coastline.every(i=>i.radius>i.oldRadius&&i.expandedLand>0),
   'Pelo menos uma ilha não ganhou terra transitável '+JSON.stringify(result));
 assert.ok(result.emptySea,'Passagem Atol-Cinzas perdeu o oceano');
 assert.equal(result.mountainSafe,true);
 assert.equal(result.newLayout,3);
 assert.equal(result.saveX,result.expectedX);
 assert.equal(result.started,true);
 assert.deepEqual(errors,[]);
 await page.screenshot({path:'artifacts/ilhas-maiores-travessia.png'});
 console.log('ISLAND_SCALE_V3_BROWSER_PASS',JSON.stringify(result));
}catch(error){
 console.error('ISLAND_SCALE_V3_BROWSER_ERROR',error);
 try{await page.screenshot({path:'artifacts/ilhas-v3-erro.png'});}catch{}
 throw error;
}finally{await browser.close()}
