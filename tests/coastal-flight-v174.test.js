import test from 'node:test';
import assert from 'node:assert/strict';
import {CIRCUITS} from '../src/systems/TrainingConfig.js';
import {ISLANDS} from '../src/world/config.js';
import {dragonCameraFraming} from '../src/game/dragonCameraFraming.js';
import {steeringRate,bankTarget} from '../src/entities/flightHandling.js';

test('coastal route follows the refuge shoreline and allows time to maneuver',()=>{
 const c=CIRCUITS.coast,refuge=ISLANDS[0];
 assert.equal(c.checkpoints.length,8);
 let distance=0,previous=[0,0,0];
 for(const p of c.checkpoints){
   const radius=Math.hypot(p[0]-refuge.x,p[2]-refuge.z);
   assert.ok(radius>refuge.r*.95&&radius<refuge.r*1.2);
   assert.ok(p[1]>=20&&p[1]<=45);
   distance+=Math.hypot(...p.map((v,i)=>v-previous[i]));
   previous=p;
 }
 assert.ok(distance/c.seconds<c.minSpeed);
 assert.ok(c.checkpoints.some(p=>p[1]>=40)&&c.checkpoints.some(p=>p[1]<=20));
});
test('chase framing anticipates movement with bounded vertical response',()=>{
 const frame=(speed,verticalSpeed)=>dragonCameraFraming({riding:true,airborne:true,speed,verticalSpeed});
 assert.ok(frame(50,0).lookAhead>frame(10,0).lookAhead);
 assert.ok(frame(30,15).lookHeight>frame(30,0).lookHeight);
 assert.ok(frame(30,-15).lookHeight<frame(30,0).lookHeight);
 assert.ok(Math.abs(frame(30,-1000).lookHeight-frame(30,0).lookHeight)<=2);
 assert.deepEqual(frame(30,NaN),frame(30,0));
});
test('flight steering supports tight turns while preserving the bank limit',()=>{
 assert.ok(steeringRate(15,true)>1.2);
 assert.ok(steeringRate(52,true)<steeringRate(15,true));
 assert.ok(Math.abs(bankTarget(1,52,true))<=.41);
 assert.equal(steeringRate(15,false),1.7);
});
