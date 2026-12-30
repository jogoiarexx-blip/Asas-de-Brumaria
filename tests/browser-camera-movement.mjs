import {mkdirSync,writeFileSync} from 'node:fs';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const browser=await chromium.launch({headless:true,args:[
  '--no-sandbox','--disable-dev-shm-usage','--enable-webgl',
  '--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'
]});
const page=await browser.newPage({viewport:{width:1200,height:720}});
const errors=[];
page.on('pageerror',e=>errors.push(String(e)));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
await page.route('**/src/main.js',async route=>{
  const response=await route.fetch(),source=await response.text();
  if(!source.includes('new Game();'))throw Error('QA Game hook missing');
  await route.fulfill({response,body:source.replace('new Game();','window.__cameraQAGame=new Game();')});
});
try{
  await page.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForFunction(()=>!!window.__cameraQAGame,null,{timeout:30000});
  await page.waitForFunction(()=>window.__cameraQAGame?.dragon?.externalDragonModel?.species==='furia_noite',null,{timeout:45000});
  const result=await page.evaluate(()=>{
    const game=window.__cameraQAGame,hero=game.hero,dragon=game.dragon;
    const flat={groundHeightAt:()=>0,heightAt:()=>0,walkable:()=>true,clearanceAt:()=>-Infinity,obstacles:[]};
    const old={
      heroWorld:hero.world,heroPos:hero.group.position.clone(),heroYaw:hero.group.rotation.y,
      dragonWorld:dragon.world,dragonPos:dragon.group.position.clone(),dragonYaw:dragon.yaw,
      dragonSpeed:dragon.speed,dragonRiding:dragon.riding,dragonAirborne:dragon.airborne,
      dragonPose:dragon.pose,orbitYaw:game.cameraOrbit.yaw
    };
    const input=(x,z,yaw)=>({
      cameraYaw:yaw,
      axis:(negative,positive)=>negative==='w'?z:x,
      isDown:()=>false
    });
    const runHero=(yaw,x,z)=>{
      hero.world=flat;hero.mounted=false;
      hero.group.position.set(0,0,0);hero.group.rotation.y=0;
      const press=input(x,z,yaw);
      for(let i=0;i<60;i++)hero.update(1/60,press,i/60);
      return {x:hero.group.position.x,z:hero.group.position.z,yaw:hero.group.rotation.y};
    };
    const runDragon=(yaw,x,z,airborne=false)=>{
      dragon.world=flat;
      dragon.group.position.set(0,airborne?15:2.58,0);
      dragon.yaw=0;dragon.speed=0;dragon.airborne=airborne;dragon.takeoffTime=airborne?2:0;
      dragon.mount();
      const press=input(x,z,yaw);
      for(let i=0;i<145;i++)dragon.update(1/60,press,i/60);
      return {x:dragon.group.position.x,z:dragon.group.position.z,
        yaw:dragon.yaw,speed:dragon.speed,airborne:dragon.airborne,
        heading:{x:dragon.forward().x,z:dragon.forward().z}};
    };
    let results;
    try{
      // 90-degree orbit: W points west (-X) for both hero and dragon.
      game.cameraOrbit.yaw=Math.PI/2;
      const heroWest=runHero(game.cameraOrbit.yaw,0,-1);
      const heroNorth=runHero(0,0,-1);
      const heroSouth=runHero(Math.PI,0,-1);
      const heroRight=runHero(Math.PI/2,1,0);
      const dragonWest=runDragon(Math.PI/2,0,-1);
      const dragonNorth=runDragon(0,0,-1);
      const dragonBrake=runDragon(0,0,1,true);
      results={heroWest,heroNorth,heroSouth,heroRight,dragonWest,dragonNorth,dragonBrake};
    }finally{
      hero.world=old.heroWorld;hero.group.position.copy(old.heroPos);hero.group.rotation.y=old.heroYaw;
      dragon.world=old.dragonWorld;dragon.group.position.copy(old.dragonPos);
      dragon.yaw=old.dragonYaw;dragon.speed=old.dragonSpeed;
      dragon.riding=old.dragonRiding;dragon.airborne=old.dragonAirborne;
      dragon.pose=old.dragonPose;dragon.group.rotation.y=old.dragonYaw;
      game.cameraOrbit.yaw=old.orbitYaw;
    }
    return results;
  });
  assert.ok(result.heroWest.x<-3&&Math.abs(result.heroWest.z)<.5,JSON.stringify(result));
  assert.ok(result.heroNorth.z<-3&&Math.abs(result.heroNorth.x)<.5,JSON.stringify(result));
  assert.ok(result.heroSouth.z>3&&Math.abs(result.heroSouth.x)<.5,JSON.stringify(result));
  assert.ok(result.heroRight.z<-3&&Math.abs(result.heroRight.x)<.5,JSON.stringify(result));
  assert.ok(result.dragonWest.x<-3&&result.dragonWest.heading.x<-.85,
    'mounted dragon does not steer into camera heading: '+JSON.stringify(result));
  assert.ok(result.dragonNorth.z<-3&&result.dragonNorth.heading.z<-.9,JSON.stringify(result));
  assert.ok(result.dragonBrake.speed<5,'S must still brake the airborne dragon');
  // Fly the real training state through each gate and test the full
  // obstacle grid, including scenery outside the coastal mesh.
  const coast=await page.evaluate(async()=>{
    const g=window.__cameraQAGame;
    const {moveFlightWithCollisions}=await import('./src/utils/spatialSweep.js');
    const {training,world,dragon}=g;
    const shore=g.scene.getObjectByName('PENHASCOS_DO_REFUGIO');
    const lamp=world.villageLamps.find(l=>l.name==='LUZ_DO_PORTO');
    world.setNightGlow(0);
    const day=lamp.material.emissiveIntensity;
    if(world.lanternGlow.visible)throw Error('Brilho diurno ativo');
    if(!world.lampBatch.isInstancedMesh||world.villageLamps.some(lamp=>
      lamp.parent||lamp.material!==world.lampBatch.material||lamp.geometry!==world.lampBatch.geometry))
      throw Error('Lanternas duplicadas na cena');
    world.setNightGlow(1);
    const lit=lamp.material.emissiveIntensity>day;
    const blocked=[];
    g.progression.circuits=1;
    g.ui.stable.classList.remove('hidden');
    g.ui.renderStable(g);
    document.getElementById('train-coast').click();
    if(!training.active||training.mode!=='coast')throw Error('Rota indisponível no estábulo');
    const before=g.progression.points;
    dragon.riding=true;dragon.airborne=true;dragon.speed=24;
    const gates=training.definition.checkpoints;
    for(const [i,[x,y,z]] of gates.entries()){
      if(i>0){
        const [a,b,c]=gates[i-1];
        const hit=moveFlightWithCollisions({x:a,y:b,z:c},{x:x-a,y:y-b,z:z-c},
          1.15,1.65,world.obstacleGrid,(u,v)=>world.groundHeightAt(u,v,1.15));
        if(hit.blockedHorizontal||hit.blockedVertical)blocked.push(i);
      }
      dragon.group.position.set(x,y,z);
      training.update(2,i*2,dragon);
    }
    g.camera.position.set(-20,24,101);
    g.camera.lookAt(-66,20,83);
    g.renderer.render(g.scene,g.camera);
    const image=g.renderer.domElement.toDataURL('image/png').split(',')[1];
    return {image,blocked,lit,triangles:shore.geometry.attributes.position.count/3,
      completed:!training.active&&training.progress===8,reward:g.progression.points-before};
  });
  mkdirSync('artifacts',{recursive:true});
  writeFileSync('artifacts/arco-do-refugio.png',Buffer.from(coast.image,'base64'));
  delete coast.image;
  assert.deepEqual(coast.blocked,[]);
  assert.ok(coast.lit&&coast.completed&&coast.triangles>0&&coast.triangles<12000,JSON.stringify(coast));
  assert.equal(coast.reward,2);
  console.log('REFUGE_COAST_PASS',JSON.stringify(coast));
  const flow=await page.evaluate(async()=>{
    const g=window.__cameraQAGame,d=g.dragon,fx=g.flightTrails;
    const {THERMALS}=await import('/src/entities/FlightFlow.js');
    d.mount();g.hero.setMounted(true,{animate:false});d.setWind(0);
    const held=new Set(['z']);
    const commands={cameraYaw:0,isDown:(...keys)=>keys.some(k=>held.has(k)),
      axis:key=>key==='w'?-1:0};
    function place(x,y,z){
      d.group.position.set(x,y,z);d.yaw=0;d.airborne=true;d.takeoffTime=3;
      d.speed=d.stats.flightSpeed;d.verticalVelocity=0;d.resetFlow();
    }
    let time=0;
    function advance(){
      time+=1/30;d.update(1/30,commands,time);fx.update(1/30,time,d,'balanced');fx.prepare();
    }
    place(430,97,-260);
    let peak=0,fastest=0;
    for(let i=0;i<150;i++){
      advance();peak=Math.max(peak,d.speed);fastest=Math.min(fastest,d.verticalVelocity);
      if(!d.airborne||d.group.position.y<2.69)throw Error('Pouso indevido na água');
    }
    if(peak<d.stats.flightSpeed+12||fastest>-30||d.skim<.7||!fx.spray.visible)
      throw Error('Mergulho não virou rasante');
    const spray=fx.spray.count;
    const xs=Array.from({length:spray},(_,i)=>fx.spray.instanceMatrix.array[i*16+12]);
    if(Math.min(...xs)>428||Math.max(...xs)<432||!xs.every(Number.isFinite))
      throw Error('Spray não se separou sob as duas asas');
    g.camera.position.copy(d.group.position);g.camera.position.y+=5;g.camera.position.z+=20;
    g.camera.lookAt(d.group.position);g.renderer.render(g.scene,g.camera);
    // Compare identical frames with and without the dragon, independently
    // of the rider and wake. Check the first frame after rapid movement.
    const canvas=g.renderer.domElement;
    const capture=document.createElement('canvas');
    capture.width=canvas.width;capture.height=canvas.height;
    const ctx=capture.getContext('2d',{willReadFrequently:true});
    const pixels=()=>{
      ctx.drawImage(canvas,0,0);
      return ctx.getImageData(0,0,canvas.width,canvas.height).data;
    };
    const shown=pixels(),image=capture.toDataURL('image/png').split(',')[1];
    const model=d.externalDragonModel.root;
    model.visible=false;
    g.renderer.render(g.scene,g.camera);
    const hidden=pixels();
    model.visible=true;
    let dragonPixels=0;
    for(let k=0;k<shown.length;k+=4){
      if(Math.abs(shown[k]-hidden[k])+Math.abs(shown[k+1]-hidden[k+1])+Math.abs(shown[k+2]-hidden[k+2])>70)
        dragonPixels++;
    }
    if(dragonPixels<canvas.width*canvas.height*.002)throw Error('Dragão ausente no rasante. Pixels visíveis '+dragonPixels);
    held.clear();
    const gain=[];
    for(const {x,z,r} of THERMALS.filter(c=>c.x<650)){
      if(g.world.clearanceAt(x,z,r)>0)throw Error('Corrente obstruída em '+x);
      place(x,6,z+r+8);
      for(let i=0;i<Math.ceil((2*r+16)*30/d.stats.flightSpeed);i++)advance();
      gain.push(d.group.position.y-6);
      if(!fx.wind.visible||d.group.position.y<16||fx.spray.count)throw Error('Falha na ascensão em '+x);
    }
    held.add('space');held.add('z');advance();
    if(d.verticalVelocity<=0||d.dive)throw Error('Subida não prevaleceu sobre o mergulho');
    return {peak,fastest,spray,gain,dragonPixels,image};
  });
  writeFileSync('artifacts/rasante.png',Buffer.from(flow.image,'base64'));
  delete flow.image;
  console.log('FLIGHT_FLOW_PASS',JSON.stringify(flow));
  assert.deepEqual(errors,[],'Browser/WebGL console errors');
  console.log('CAMERA_RELATIVE_BROWSER_PASS',JSON.stringify(result));
}catch(error){
  console.error('CAMERA_RELATIVE_BROWSER_FAILURE',error);
  throw error;
}finally{await browser.close();}
