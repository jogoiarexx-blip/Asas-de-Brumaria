import test from 'node:test';
import assert from 'node:assert/strict';
import {CIRCUITS} from '../src/systems/TrainingConfig.js';
import {RING_POSITIONS} from '../src/world/config.js';
import {refugeCoast} from '../src/world/refugeCoast.js';
import {moveFlightWithCollisions,resolveCameraPosition} from '../src/utils/spatialSweep.js';
import {ObstacleGrid} from '../src/utils/ObstacleGrid.js';

const rocks=refugeCoast();
const grid=new ObstacleGrid(()=>rocks);
test('coastal rocks leave flight corridors to the training and story rings',()=>{
  for(const {checkpoints} of [...Object.values(CIRCUITS),{checkpoints:RING_POSITIONS}]){
    let start={x:0,y:28,z:0};
    for(const [x,y,z] of checkpoints){
      const end=moveFlightWithCollisions(start,{x:x-start.x,y:y-start.y,z:z-start.z},4,3,grid);
      assert.ok(!end.blockedHorizontal&&!end.blockedVertical,'roadblock near '+[x,y,z]);
      start={x,y,z};
    }
  }
});
test('two stone bridges allow flight, block ascents and stop the camera above the opening',()=>{
  for(const i of [5,7]){
    const [x,y,z]=CIRCUITS.coast.checkpoints[i];
    const start={x,y,z};
    const ceiling=moveFlightWithCollisions(start,{x:0,y:42,z:0},1.15,1.65,grid);
    assert.ok(ceiling.blockedVertical&&ceiling.y>y+12&&ceiling.y<y+17);
    assert.ok(resolveCameraPosition(start,{x,y:y+40,z},grid).clipped);
    assert.equal(resolveCameraPosition(start,{x,y:y+9,z},grid).clipped,false);
  }
});
