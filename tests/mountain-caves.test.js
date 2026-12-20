import test from 'node:test';
import assert from 'node:assert/strict';
import {PASSES,caveSections,caveVolumes} from '../src/world/MountainCaves.js';
import {BOAT_POSITIONS,MOUNTAIN_ENTRY} from '../src/systems/ExpeditionRules.js';
import {ObstacleGrid} from '../src/utils/ObstacleGrid.js';
import {moveFlightWithCollisions,resolveCameraPosition} from '../src/utils/spatialSweep.js';

for(const pass of PASSES){
  const sections=caveSections(pass),volumes=caveVolumes(sections);
  const grid=new ObstacleGrid(()=>volumes);
  test(pass.name+' — both directions leave room for wings and chase camera',()=>{
    for(const sign of [-1,1]){
      const x=sign===1?pass.west-10:pass.east+10;
      const y=pass.altitude,z=pass.z;
      const end=moveFlightWithCollisions({x,y,z},{x:sign*(pass.east-pass.west+20),y:0,z:0},6,4,grid);
      assert.equal(end.blockedHorizontal,false);
      assert.ok(Math.abs(end.x-(sign===1?pass.east+10:pass.west-10))<.01);
      for(const section of sections){
        const start={x:section.x,y:y+4,z};
        assert.equal(resolveCameraPosition(start,{x:start.x-sign*24,y:y+9,z},grid).clipped,false);
      }
    }
  });
  test(pass.name+' — a dive from above and an ascent from inside both stop at rock',()=>{
    const x=(pass.west+pass.east)/2,z=pass.z,y=pass.altitude;
    const ascend=moveFlightWithCollisions({x,y,z},{x:0,y:90,z:0},1.15,1.65,grid);
    const dive=moveFlightWithCollisions({x,y:109,z},{x:0,y:-105,z:0},1.15,1.65,grid);
    assert.ok(ascend.blockedVertical&&dive.blockedVertical&&dive.y>ascend.y);
    for(const sign of [-1,1]){
      const side=moveFlightWithCollisions({x,y,z},{x:0,y:0,z:sign*75},1.15,1.65,grid);
      assert.ok(side.blockedHorizontal);
      assert.ok(resolveCameraPosition({x,y,z},{x,y,z:z+sign*50},grid).clipped);
    }
  });
  test(pass.name+' — the portal and firing approaches stay clear',()=>{
    for(const [x,y,z] of BOAT_POSITIONS){
      const end=moveFlightWithCollisions({x,y,z:z+66},{x:0,y:0,z:-66},7,4,grid);
      assert.ok(!end.blockedHorizontal);
    }
    assert.equal(moveFlightWithCollisions(MOUNTAIN_ENTRY,{x:60,y:0,z:0},6,5,grid).blockedHorizontal,false);
  });
}
