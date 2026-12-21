import test from 'node:test';
import assert from 'node:assert/strict';
import {THERMALS,thermalLift,skimStrength,carrySpeed,diveStrength,descentTarget} from '../src/entities/FlightFlow.js';
import {wingPose} from '../src/entities/wingPose.js';
import {dragonAnimationState} from '../src/entities/dragonClipMap.js';
import {ISLANDS} from '../src/world/config.js';
import {PASSES} from '../src/world/MountainCaves.js';
import {CIRCUITS} from '../src/systems/TrainingConfig.js';

test('cinco correntes estão em água aberta, fora dos aros costeiros e das galerias',()=>{
  assert.equal(THERMALS.length,5);
  for(const {x,z,r} of THERMALS){
    for(const island of ISLANDS)assert.ok(Math.hypot(x-island.x,z-island.z)>island.r+r);
    for(const [u,,v] of CIRCUITS.coast.checkpoints)assert.ok(Math.hypot(x-u,z-v)>r+10);
    for(const pass of PASSES)assert.ok(Math.hypot(Math.max(0,pass.west-x,x-pass.east),z-pass.z)>r+24);
  }
});
test('sustentação diminui na borda e no topo e não captura voo lento',()=>{
  for(const {x,z,r,top} of THERMALS){
    const at=(dx,y,s=30)=>thermalLift({x:x+dx,y,z},s);
    assert.equal(at(0,12),17);
    assert.equal(at(0,12,7),0);
    assert.ok(at(r*.8,20)>0&&at(r*.8,20)<at(0,20));
    assert.equal(at(r,20),0);
    assert.ok(at(0,top-8)<at(0,top-19));
    assert.equal(at(0,top),0);
  }
});
test('só a altura perdida dá impulso, limitado e cancelado pelo freio e pelo impacto',()=>{
  assert.equal(carrySpeed(0,-1,1,.04,false,false),0);
  assert.equal(carrySpeed(0,1,0,.04,false,false),0);
  assert.equal(carrySpeed(14,1,1,.04,true,false),0);
  assert.equal(carrySpeed(14,1,1,.04,false,true),0);
  for(const hz of [20,30,60,120]){
    let reserve=0;
    for(let i=0;i<hz;i++)reserve=carrySpeed(reserve,30/hz,1,1/hz,false,false);
    assert.ok(Math.abs(reserve-10.2)<1e-6);
    for(let i=0;i<hz;i++)reserve=carrySpeed(reserve,30/hz,1,1/hz,false,false);
    assert.equal(reserve,18);
    for(let i=0;i<5*hz;i++)reserve=carrySpeed(reserve,0,0,1/hz,false,false);
    assert.equal(reserve,0);
  }
});
test('mergulho perde intensidade ao nivelar e mantém a aproximação lenta para pouso',()=>{
  assert.equal(diveStrength(60,30),1);
  assert.equal(diveStrength(60,10),0);
  assert.equal(diveStrength(10,35),0);
  assert.equal(descentTarget(-20,1,60,true),-35);
  assert.equal(descentTarget(-20,0,2,false),-7);
  assert.ok(Math.abs(descentTarget(-20,0,0,true))<.01);
});
test('rasante exige água, altitude baixa e velocidade, com asas em planeio',()=>{
  assert.equal(skimStrength(32,2.7,-2),1);
  assert.equal(skimStrength(32,2.7,0),0);
  assert.equal(skimStrength(32,6,-2),0);
  assert.equal(skimStrength(14,2.7,-2),0);
  const base={phase:'cruise',speed:40,climbing:-26,airborne:true};
  assert.ok(wingPose({...base,dive:1}).sweep<wingPose(base).sweep);
  assert.equal(dragonAnimationState({...base,dive:1}),'glide');
  assert.equal(dragonAnimationState({...base,skim:.8}),'glide');
  assert.equal(dragonAnimationState({...base,skim:.8,attackTime:.1}),'attack');
});
