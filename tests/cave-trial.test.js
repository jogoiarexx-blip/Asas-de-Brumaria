import {test} from 'node:test';
import assert from 'node:assert/strict';
import {CaveTrial} from '../src/systems/CaveTrial.js';
import {PASSES} from '../src/world/MountainCaves.js';
import {MountainSurvey,CAVE_TRIAL} from '../src/systems/MountainSurvey.js';
import {normalizeSave} from '../src/systems/SaveSystem.js';
import {medal} from '../src/systems/TrainingConfig.js';

function setup(){
  const original={x:806,y:55,z:35};
  const beacon={position:{...original,set(x,y,z){Object.assign(this,{x,y,z});}},material:{color:{setHex(value){this.value=value;}}}};
  const race=new CaveTrial(PASSES,beacon);
  const position={},dragon={group:{position},riding:true,airborne:true};
  const tick=(x,y=17,z=-207,dt=.05)=>{
    Object.assign(position,{x,y,z});
    return race.update(dt,dragon);
  };
  race.start();
  return {race,beacon,dragon,tick,original};
}

test('o relógio só parte em voo pela boca oeste das Marés e não aceita atalhos',()=>{
  const {race,tick,dragon}=setup();
  assert.equal(race.waypoint({x:798,z:35}).x,813);
  assert.equal(race.waypoint({x:818,z:-207}).x,868);
  tick(869);tick(866);tick(870,29);
  assert.equal(race.running,false);
  tick(864);tick(869);
  assert.ok(race.inside&&race.running);
  assert.equal(race.elapsed,0);
  assert.match(tick(1045).message,/interrompido/);
  assert.equal(race.active,false);
  race.start();tick(864);tick(869);dragon.airborne=false;
  assert.match(tick(872).message,/Pouso/);
  assert.equal(race.active,false);
});

test('sair da linha exige refazer a gruta sem parar o cronômetro e o limite cancela a prova',()=>{
  const {race,tick}=setup();
  tick(864);tick(869);tick(871,23);tick(873,29);
  assert.match(tick(875,32).message,/perdido/);
  assert.equal(race.inside,false);
  assert.ok(race.running&&race.elapsed>0);
  assert.match(tick(876,32,-207,CAVE_TRIAL.seconds).message,/esgotado/);
  assert.equal(race.active,false);
});

test('percurso completo com os três túneis na ordem e no sentido certos restaura o mesmo aro',()=>{
  const {race,beacon,tick,original}=setup();
  let prev=[857,17,-207],result;
  tick(...prev);
  for(const [index,dir] of [[0,1],[2,1],[1,-1]]){
    const pass=PASSES[index];
    const entry=dir===1?pass.west:pass.east,exit=dir===1?pass.east:pass.west;
    assert.equal(race.leg.pass,pass);
    assert.equal(beacon.position.x,entry);
    const next=[entry-dir*10,pass.altitude,pass.z];
    const steps=Math.ceil(Math.hypot(...next.map((v,i)=>v-prev[i]))/2);
    for(let n=1;n<=steps;n++)tick(...next.map((v,i)=>prev[i]+(v-prev[i])*n/steps));
    for(let x=next[0];dir*(exit-x)>0;x+=dir*2){
      tick(x,pass.altitude,pass.z);
      if(x===entry)assert.equal(beacon.position.x,exit);
    }
    prev=[exit,pass.altitude,pass.z];
    result=tick(...prev);
  }
  assert.equal(race.completed,3);
  assert.ok(result.ms>0&&result.ms<=CAVE_TRIAL.seconds*1000);
  assert.equal(race.active,false);
  for(const key in original)assert.equal(beacon.position[key],original[key]);
  assert.equal(beacon.material.color.value,0x8bf2e9);
});

test('só a primeira vitória rende pontos e o save guarda o menor tempo válido',()=>{
  const survey=new MountainSurvey();
  const base={version:1,mission:{stage:7},progression:{}};
  assert.equal(normalizeSave(base).survey.trialBest,0);
  assert.deepEqual(survey.finishTrial(90000),{reward:4,record:true});
  const restored=new MountainSurvey(normalizeSave({...base,survey:survey.snapshot()}).survey);
  assert.deepEqual(restored.finishTrial(95000),{reward:0,record:false});
  assert.deepEqual(restored.finishTrial(55000),{reward:0,record:true});
  assert.equal(restored.snapshot().trialBest,55000);
  assert.equal(medal(CAVE_TRIAL,55000),'Ouro');
  assert.equal(medal(CAVE_TRIAL,90000),'Prata');
  assert.equal(medal(CAVE_TRIAL,90001),'Bronze');
  for(const ms of [0,-1,1.5,'123',150001,Infinity])assert.equal(new MountainSurvey({trialBest:ms}).trialBest,0);
});
