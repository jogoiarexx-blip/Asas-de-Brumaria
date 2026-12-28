import test from 'node:test';
import assert from 'node:assert/strict';
import {MOUNTAIN_EXIT,MOUNTAIN_ENTRY,MOUNTAIN_PORTAL,ExpeditionProgress,shouldEnterMountain,shouldExitMountain} from '../src/systems/ExpeditionRules.js';
import {MountainRoutes} from '../src/systems/MountainRoutes.js';
import {MountainSurvey,REVEAL_RADIUS,NESTS} from '../src/systems/MountainSurvey.js';
import {PASSES} from '../src/world/MountainCaves.js';

function trip(phase='complete'){
  const survey=new MountainSurvey();
  const wildlife={survey,leaders:[{x:901,y:74,z:-51},{x:1030,y:55,z:60}],nests:NESTS.map(n=>({...n,y:18}))};
  const progress=new ExpeditionProgress();
  progress.phase=phase;
  const region={progress,wildlife,passes:PASSES,boats:[{position:{x:900}},{position:{x:1000}}],boss:{position:{x:1100}}};
  const routes=new MountainRoutes();
  return {region,survey,resolve:(position=MOUNTAIN_ENTRY,cycle=false)=>routes.resolve(region,position,cycle)};
}

test('o aro tem a mesma altura e raio do gatilho e não captura voos distantes',()=>{
  for(const [center,check] of [[MOUNTAIN_PORTAL,shouldEnterMountain],[MOUNTAIN_EXIT,shouldExitMountain]]){
    assert.equal(check(center,true),true);
    assert.equal(check(center,false),false);
    for(const p of [{...center,x:center.x+10},{...center,y:center.y+center.enterRadius+1},
      {...center,z:center.z-300},{...center,y:center.y+8,z:center.z+10},{...center,y:NaN},null])
      assert.equal(check(p,true),false);
    assert.equal(check({...center,x:center.x-3,y:center.y-5,z:center.z+3},true),true);
  }
  assert.equal(shouldExitMountain(MOUNTAIN_ENTRY,true),false);
  assert.equal(shouldExitMountain({x:712,y:55,z:35},true),false);
});

test('a rota principal acompanha os navios, o chefe e o portal',()=>{
  const {region,resolve}=trip('boats');
  assert.equal(resolve().point,region.boats[0].position);
  region.progress.hitBoat(0);region.progress.hitBoat(0);
  assert.equal(resolve().point,region.boats[1].position);
  region.progress.phase='boss';
  assert.equal(resolve().point,region.boss.position);
  region.progress.phase='return';
  assert.equal(resolve().point,MOUNTAIN_EXIT);
  assert.equal(resolve(undefined,true).id,'flock0');
});

test('o destino segue o líder e remove descobertas concluídas sem antecipar ovos',()=>{
  const {region,survey,resolve}=trip();
  assert.equal(resolve().id,'flock0');
  region.wildlife.leaders[0]={x:995,y:77,z:-55};
  assert.equal(resolve().point,region.wildlife.leaders[0]);
  survey.flocks.fill(true);
  const nest=region.wildlife.nests[0],area=resolve().point;
  const gap=Math.hypot(area.x-nest.x,area.z-nest.z);
  assert.ok(gap>12&&gap<REVEAL_RADIUS);
  assert.deepEqual(resolve(area).point,{x:nest.x,y:nest.y+8,z:nest.z});
  survey.nests[0]=true;
  assert.equal(resolve().id,'nest1');
});

test('a rota de gruta muda para a saída nos dois sentidos e volta ao portal após completar tudo',()=>{
  const {survey,resolve}=trip();
  survey.flocks.fill(true);survey.nests.fill(true);
  const pass=PASSES[0];
  for(const [entry,exit] of [[pass.west,pass.east],[pass.east,pass.west]]){
    const position={x:entry,z:pass.z};
    assert.equal(resolve(position).point.x,entry);
    survey.crossing={index:0,exit};
    assert.equal(resolve(position).point.x,exit);
    survey.crossing=null;
  }
  assert.equal(resolve(undefined,true).id,'pass1');
  survey.crossed.fill(true);
  assert.equal(resolve().point,MOUNTAIN_EXIT);
  assert.equal(resolve(undefined,true).point,MOUNTAIN_EXIT);
});
