import test from 'node:test';
import assert from 'node:assert/strict';
import {CIRCUITS,CUP,cupLock,medal,raceTime,readCup} from '../src/systems/TrainingConfig.js';
import {ISLANDS} from '../src/world/config.js';
import {thermalLift} from '../src/entities/FlightFlow.js';
import {normalizeSave} from '../src/systems/SaveSystem.js';

test('29 novos aros, rotas dentro do arquipélago e tempo suficiente para o dragão inicial',()=>{
  assert.equal(Object.keys(CIRCUITS).length,7);
  assert.equal(Object.values(CUP).flatMap(c=>c.checkpoints).length,29);
  for(const race of Object.values(CUP)){
    let distance=0,prev=[0,14,0];
    for(const [x,y,z] of race.checkpoints){
      assert.ok(Math.abs(x)<620&&Math.abs(z)<620&&y>=10&&y<100);
      assert.ok(Math.hypot(x-633,z+192.5)>30);
      const leg=Math.hypot(x-prev[0],y-prev[1],z-prev[2]);
      assert.ok(leg>55);
      distance+=leg;prev=[x,y,z];
      if(y<25)assert.ok(ISLANDS.every(i=>Math.hypot(x-i.x,z-i.z)>i.r+9));
    }
    assert.ok(race.minSpeed<30&&distance/31<race.gold);
    assert.ok(race.gold<race.silver&&race.silver<race.seconds);
  }
  for(const island of ISLANDS){
    assert.ok(CUP.grand.checkpoints.some(([x,y,z])=>x===island.x&&z===island.z&&y>island.h+20));
  }
  assert.equal(CUP.wind.checkpoints.filter(([x,y,z])=>thermalLift({x,y,z},22)>0).length,2);
});
test('Copa exige treino, final exige os dois resultados, provas antigas seguem livres',()=>{
  assert.ok(cupLock('tide',0,{}));
  assert.equal(cupLock('wind',1,{}),'');
  assert.equal(cupLock('basic',0,{}),'');
  assert.ok(cupLock('grand',10,{wind:64000}));
  assert.equal(cupLock('grand',3,{tide:80000,wind:87000}),'');
});
test('recordes em milissegundos sobrevivem ao save sem aceitar chaves e tempos inválidos',()=>{
  const old={version:1,progression:{points:7},mission:{stage:2}};
  assert.deepEqual(normalizeSave(old).cup,{});
  const cup={tide:53121,wind:87001,grand:201000};
  const saved=normalizeSave({...old,cup});
  assert.deepEqual(normalizeSave(JSON.parse(JSON.stringify(saved))).cup,cup);
  assert.deepEqual(readCup({grand:Infinity,wind:'23',tide:-1,other:5}),{});
  assert.deepEqual(readCup({grand:330001,wind:2.5,tide:0}),{});
  assert.equal(saved.progression.points,7);
});
test('medalhas e recordes distinguem um milissegundo no limite de cada faixa',()=>{
  for(const def of Object.values(CUP)){
    assert.equal(medal(def,def.gold*1000),'Ouro');
    assert.equal(medal(def,def.gold*1000+1),'Prata');
    assert.equal(medal(def,def.silver*1000),'Prata');
    assert.equal(medal(def,def.silver*1000+1),'Bronze');
  }
  assert.equal(raceTime(90123),'1 min 30,123 s');
});
