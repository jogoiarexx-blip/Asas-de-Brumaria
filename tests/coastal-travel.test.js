import test from 'node:test';
import assert from 'node:assert/strict';
import {LAUNCHES,GROTTOES,inGrotto,readGrottoes,launchPose,steerBoat} from '../src/systems/CoastalTravel.js';
import {onDeck} from '../src/world/HarborRoutes.js';
import {ObstacleGrid} from '../src/utils/ObstacleGrid.js';
import {normalizeSave} from '../src/systems/SaveSystem.js';
const input=(thrust,turn=0)=>({axis:key=>key==='w'?-thrust:turn});
const sea=(items=[])=>({heightAt:()=>-2,obstacleGrid:new ObstacleGrid(()=>items)});

for(const spec of LAUNCHES){
  test(spec.name+' boards from dry ground, clears its own hull and can reverse',()=>{
    const p=launchPose(spec),hull={...p,bottom:-1,top:.6,radius:2.48,moving:true};
    const world=sea([hull]);
    assert.ok(onDeck(spec.board.x,spec.board.z));
    assert.ok(!onDeck(p.x,p.z));
    for(let j=0;j<80;j++)steerBoat(p,spec,input(1),.05,world,hull);
    assert.equal(p.speed,spec.cruise);
    const {yaw,z}=p;
    for(let j=0;j<80;j++)steerBoat(p,spec,input(-1),.05,world,hull);
    assert.ok(p.z<z&&p.speed<0);
    steerBoat(p,spec,input(0,1),.05,world,hull);
    assert.ok(p.yaw<yaw);
  });
  test(spec.name+' stops at rock or land but travels under a stone roof',()=>{
    const p={x:0,z:0,speed:0,yaw:0};
    const world=sea([{x:0,z:8,bottom:11,top:18,radius:6},{x:0,z:23,bottom:-3,top:7,radius:4}]);
    for(let j=0;j<60;j++)steerBoat(p,spec,input(1),.05,world);
    assert.ok(p.z>15&&p.z<=16.56);
    const beach=sea();beach.heightAt=(x,z)=>z>24?0:-2;
    for(let j=0;j<60;j++)steerBoat(p,spec,input(1),.05,beach);
    assert.ok(p.z>23&&p.z<=24);
  });
}
test('each grotto is discovered behind the water at low altitude only',()=>{
  assert.equal(GROTTOES.length,2);
  for(const g of GROTTOES){
    const p={x:g.x,z:g.z+8*g.sign,y:4};
    assert.ok(inGrotto(p,g));
    for(const q of [{y:16},{z:g.z+26*g.sign},{x:g.x+8},{z:g.z-3*g.sign}])
      assert.ok(!inGrotto({...p,...q},g));
  }
});
test('existing saves start with no grotto claims, repeat or unknown IDs are discarded',()=>{
  const saved={version:1,mission:{stage:4},progression:{points:5}};
  assert.deepEqual(normalizeSave(saved).grottoes,[]);
  assert.deepEqual(readGrottoes('prisma'),[]);
  const result=normalizeSave({...saved,grottoes:['prisma','prisma','bad','ambar']});
  assert.deepEqual(result.grottoes,['prisma','ambar']);
  assert.equal(result.mission.stage,4);
  assert.equal(result.progression.points,5);
});
