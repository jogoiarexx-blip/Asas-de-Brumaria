import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from '../vendor/three.module.js';
import {CoastalView} from '../src/world/CoastalView.js';
import {enemySimulationStep} from '../src/systems/ActorLOD.js';

const code=readFileSync(new URL('../src/entities/VillageLimbs.js',import.meta.url),'utf8')
  .replace("from 'three'",`from '${new URL('../vendor/three.module.js',import.meta.url)}'`);
const {VillageLimbs}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));

test('braços e pernas compartilham um lote que acompanha cada ombro e quadril',()=>{
  const a=new VillageLimbs(new THREE.Color(0x447799)),b=new VillageLimbs();
  assert.equal(a.count,4);
  assert.equal(a.castShadow,true);
  assert.equal(a.geometry,b.geometry);
  assert.equal(a.material,b.material);
  assert.notEqual(a.instanceMatrix,b.instanceMatrix);
  const version=a.instanceMatrix.version;
  a.pose(0);
  assert.equal(a.instanceMatrix.version,version);
  const matrix=new THREE.Matrix4(),point=new THREE.Vector3();
  for(const stride of [-.43,0,.43]){
    a.pose(stride);
    for(let i=0;i<4;i++){
      const arm=i%2===1,side=i<2?-1:1;
      a.getMatrixAt(i,matrix);
      const start=new THREE.Vector3(side*(arm?.56:.25),arm?2.13:.95,0);
      const offset=arm?new THREE.Vector3(side*.11,-.95,.17):new THREE.Vector3(0,-.8,0);
      offset.applyAxisAngle(new THREE.Vector3(1,0,0),side*stride*(arm?-.65:1));
      assert.ok(point.set(0,-.5,0).applyMatrix4(matrix).distanceTo(start)<1e-5);
      assert.ok(point.set(0,.5,0).applyMatrix4(matrix).distanceTo(start.add(offset))<1e-5);
      assert.ok(a.boundingSphere.containsPoint(point));
    }
  }
  assert.equal(b.stride,0);
});

test('lanternas usam um lote e conservam a oclusão individual sem reenviar uma câmera parada',()=>{
  const batch=new THREE.InstancedMesh(new THREE.OctahedronGeometry(),new THREE.MeshBasicMaterial(),3);
  const view=Object.create(CoastalView.prototype);
  view.lamps=[0,1,2].map(i=>({active:false,box:i,matrix:new THREE.Matrix4().makeTranslation(i,0,0)}));
  view.occluded=0;
  view.frustum={intersectsBox:i=>i!==0};
  view.blocked=(_,i)=>i===1;
  view.selectLamps(batch,null,true,true);
  assert.equal(batch.count,1);
  assert.equal(batch.instanceMatrix.array[12],2);
  assert.equal(view.occluded,1);
  const version=batch.instanceMatrix.version;
  view.selectLamps(batch,null,true,true);
  assert.equal(batch.instanceMatrix.version,version);
  view.selectLamps(batch,null,true,false);
  assert.equal(batch.count,2);
  view.selectLamps(batch,null,false,false);
  assert.equal(batch.visible,false);
  view.selectLamps(batch,null,true,true);
  assert.equal(batch.visible,true);
  assert.equal(batch.count,1);
});

test('patrulha oculta preserva o tempo e desperta na margem de segurança',()=>{
  let carry=0,ticks=0,total=0;
  for(let i=0;i<600;i++){
    const step=enemySimulationStep(350,carry,1/60,'balanced',true);
    carry=step.carry;
    if(step.run){ticks++;total+=step.dt;}
  }
  assert.equal(ticks,50);
  assert.ok(Math.abs(total-10)<1e-8);
  assert.equal(enemySimulationStep(350,0,1/60,'quality',true).run,true);
  const wake=enemySimulationStep(190,.18,.01,'balanced',true);
  assert.deepEqual(wake,{run:true,dt:.19,carry:0});
});
