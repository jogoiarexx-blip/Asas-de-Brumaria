import test from 'node:test';
import assert from 'node:assert/strict';
import {ISLANDS} from '../src/world/config.js';
import {SEA_ROUTES,portPoint,onDeck,sailPose} from '../src/world/HarborRoutes.js';
import {ObstacleGrid} from '../src/utils/ObstacleGrid.js';
import {refugeCoast} from '../src/world/refugeCoast.js';
import {IslandActivities} from '../src/systems/IslandActivities.js';
import {Discovery,LANDMARKS} from '../src/systems/Discovery.js';
import {normalizeSave} from '../src/systems/SaveSystem.js';

test('continuous walking surface to both jetties, open water between them',()=>{
  const deck=(u,v)=>{const {x,z}=portPoint(u,v);return onDeck(x,z);};
  for(let i=815;i<=1270;i++)assert.ok(deck(0,i/10));
  for(let u=-28;u<=0;u+=.25)assert.ok(deck(u,127));
  for(let v=127;v<142;v+=.25)assert.ok(deck(-9,v)&&deck(-28,v));
  assert.equal(deck(-18,138),false);
  assert.equal(deck(4,96),false);
});

test('three sailing routes close smoothly and clear cliffs and shores',()=>{
  const rocks=refugeCoast();
  assert.equal(SEA_ROUTES.length,3);
  for(const [i,route] of SEA_ROUTES.entries()){
    const a=sailPose(route,0),b=sailPose(route,route.seconds);
    assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<1e-6);
    for(let j=0;j<360;j++){
      const t=route.seconds*j/360,p=sailPose(route,t),next=sailPose(route,t+.001);
      assert.ok(Math.cos(p.yaw-Math.atan2(next.x-p.x,next.z-p.z))>.999);
      assert.ok(!onDeck(p.x,p.z));
      for(const island of ISLANDS)assert.ok(Math.hypot(p.x-island.x,p.z-island.z)>island.r+12);
      for(const r of rocks)assert.ok(Math.hypot(p.x-r.x,p.z-r.z)>r.radius+8);
    }
    for(const r of SEA_ROUTES.slice(i+1)){
      assert.ok(Math.hypot(Math.max(0,Math.abs(route.x-r.x)-route.rx-r.rx),
        Math.max(0,Math.abs(route.z-r.z)-route.rz-r.rz))>6);
    }
  }
});

test('moving boats do not leave ghost collisions or force static grid rebuilds',()=>{
  const boat={x:0,z:0,radius:5,moving:true},rocks=[boat,{x:10,z:0,radius:1}];
  const grid=new ObstacleGrid(()=>rocks);
  assert.deepEqual(grid.queryCircle(0,0,1),[boat]);
  boat.z=172;
  assert.deepEqual(grid.queryCircle(0,0,1),[]);
  assert.deepEqual(grid.queryCircle(0,172,1),[boat]);
  assert.equal(grid.stats.rebuilds,1);
});

test('northern flyby and southern landing preserve previous activities and award once',()=>{
  const old=normalizeSave({version:1,mission:{stage:5},progression:{points:10},
    islandActivities:{completed:Array(7).fill(true)},discoveries:{found:LANDMARKS.slice(0,7).map(m=>m.id)}});
  const activities=new IslandActivities(old.islandActivities),discovery=new Discovery(old.discoveries);
  assert.equal(activities.total,7);assert.equal(discovery.total,7);
  for(const [i,island] of ISLANDS.entries()){
    if(i<7)continue;
    const mark=LANDMARKS[i],position={x:island.x,z:island.z,y:island.h+13};
    assert.ok(Math.abs(island.z)+island.r<640);
    assert.equal(discovery.discover(i).island,island.name);
    assert.equal(activities.tryComplete(position,{mounted:false}).ok,false);
    const state={ground:island.h,mounted:true,airborne:i===7,speed:i===7?25:0};
    if(i===8)position.y=island.h+2.58;
    assert.ok(activities.tryComplete(position,state).ok);
    assert.equal(activities.tryComplete(position,state),null);
    assert.equal(discovery.discover(i),null);
    assert.ok(Math.hypot(mark.x-position.x,mark.z-position.z)<13);
  }
  const saved=normalizeSave({...old,islandActivities:activities.snapshot(),discoveries:discovery.snapshot()});
  assert.equal(new IslandActivities(saved.islandActivities).total,9);
  assert.equal(new Discovery(saved.discoveries).total,9);
  assert.equal(saved.mission.stage,5);
});
