import test from 'node:test';
import assert from 'node:assert/strict';
import {FLOCKS,NESTS,MountainSurvey,flightPose} from '../src/systems/MountainSurvey.js';
import {normalizeSave} from '../src/systems/SaveSystem.js';
import {forestLayout} from '../src/world/MountainForest.js';
import {BOAT_POSITIONS} from '../src/systems/ExpeditionRules.js';

const rider=()=>({group:{position:{}},riding:true,airborne:true,speed:17,yaw:0});
function follow(survey,dragon,index,steps=40){
  let points=0;
  for(let k=0;k<steps;k++){
    const leaders=FLOCKS.map(route=>flightPose(route,k*.05));
    dragon.group.position=leaders[index];dragon.yaw=leaders[index].yaw;
    points+=survey.update(.05,dragon,leaders,[])?.reward??0;
  }
  return points;
}

test('Vigília exige voo contínuo, direção e movimento, inclusive após sair e voltar',()=>{
  const survey=new MountainSurvey(),d=rider();
  follow(survey,d,0,39);
  assert.ok(survey.seconds>1.9&&!survey.flocks[0]);
  d.yaw+=Math.PI;
  survey.update(.05,d,[d.group.position],[]);
  assert.equal(survey.seconds,0);
  d.airborne=false;follow(survey,d,0);d.airborne=true;
  d.speed=0;follow(survey,d,0);d.speed=17;
  follow(survey,d,0,20);survey.resetTracking();follow(survey,d,0,20);
  assert.equal(survey.flocks[0],false);
  follow(survey,d,0,20);
  assert.deepEqual(survey.flocks,[true,false]);
  const restored=new MountainSurvey(survey.snapshot());
  assert.equal(follow(restored,d,1),2);
  assert.equal(follow(new MountainSurvey(restored.snapshot()),d,1),0);
});

test('Ninhos só contam perto do chão e a recompensa não se repete após salvar',()=>{
  const nests=NESTS.map(n=>({...n,y:22})),d=rider();
  const save={version:1,mission:{stage:4},progression:{},expedition:{boatHealth:[1,2,0]}};
  const survey=new MountainSurvey(normalizeSave(save).survey);
  const visit=(i,height,tracker=survey)=>{
    d.group.position={...nests[i],y:nests[i].y+height};
    return tracker.update(.03,d,[],nests);
  };
  assert.equal(visit(0,16),null);
  d.riding=false;assert.equal(visit(0,5),null);d.riding=true;
  assert.equal(visit(0,7).reward,0);
  assert.equal(visit(0,7),null);
  assert.equal(visit(2,8).reward,0);
  assert.equal(visit(1,15).reward,2);
  const normalized=normalizeSave({...save,survey:survey.snapshot()});
  assert.deepEqual(normalized.expedition.boatHealth,[1,2,0]);
  assert.equal(visit(1,5,new MountainSurvey(normalized.survey)),null);
  assert.deepEqual(normalizeSave({...save,survey:{nests:[1,'true',true,true]}}).survey.nests,[false,false,true]);
});

test('As formações mantêm separação e apontam na direção do deslocamento',()=>{
  for(const route of FLOCKS)for(let t=0;t<36;t+=.25){
    const leader=flightPose(route,t),next=flightPose(route,t+.01);
    const heading=Math.atan2(leader.x-next.x,leader.z-next.z);
    assert.ok(Math.cos(leader.yaw-heading)>.999);
    for(const side of [-1,1]){
      const mate=flightPose(route,t,side);
      const distance=Math.hypot(mate.x-leader.x,mate.z-leader.z);
      assert.ok(distance>10&&distance<29);
      assert.ok(mate.y<100&&mate.y>55);
    }
  }
});

test('Pinhal reproduzível mantém clareiras, rochas e linhas de tiro livres',()=>{
  const rocks=[{x:1010,z:48,radius:6}];
  const build=()=>forestLayout(()=>10,rocks);
  const trees=build();
  assert.deepEqual(trees,build());assert.ok(trees.length>500);
  for(const {x,z} of trees){
    assert.ok(Math.hypot(x-1010,z-48)>=9);
    for(const n of NESTS)assert.ok(Math.hypot(n.x-x,n.z-z)>=17);
    for(const [bx,,bz] of BOAT_POSITIONS)assert.ok(Math.abs(bx-x)>=13||z<bz-15||z>=bz+80);
  }
});
