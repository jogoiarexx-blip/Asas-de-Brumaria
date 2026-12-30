import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.js';
import {NatureView} from '../src/world/NatureView.js';

function setup(){
  const mesh=new THREE.InstancedMesh(new THREE.SphereGeometry(1),new THREE.MeshBasicMaterial(),3);
  const camera=new THREE.PerspectiveCamera(90,1,1,100);
  const view=new NatureView(THREE);
  for(const [i,z] of [10,-10,20].entries()){
    mesh.setMatrixAt(i,new THREE.Matrix4().makeTranslation(0,0,z));
    mesh.setColorAt(i,new THREE.Color(i/2,.5,1));
  }
  function render(angle=0,padding=0){
    view.end();
    camera.rotation.y=angle;
    camera.updateMatrixWorld();
    const frustum=new THREE.Frustum().setFromProjectionMatrix(
      new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    view.select(mesh,frustum,padding);
    return mesh.count;
  }
  return {view,mesh,render};
}

test('a seleção preserva a ordem das cores e devolve os dados originais após cada passe',()=>{
  const {view,mesh,render}=setup();
  const matrices=mesh.instanceMatrix.array,tints=mesh.instanceColor.array;
  assert.equal(render(),1);
  assert.equal(mesh.instanceMatrix.array[14],-10);
  assert.equal(mesh.instanceColor.array[0],.5);
  const version=mesh.instanceMatrix.version;
  assert.equal(render(),1);
  assert.equal(mesh.instanceMatrix.version,version);
  assert.equal(render(Math.PI),2);
  assert.equal(mesh.instanceColor.array[3],1);
  assert.equal(mesh.instanceMatrix.array[30],20);
  assert.deepEqual(mesh.instanceMatrix.updateRanges,[{start:0,count:32}]);
  view.end();
  assert.equal(mesh.count,3);
  assert.equal(mesh.instanceMatrix.array,matrices);
  assert.equal(mesh.instanceColor.array,tints);
  assert.equal(mesh.frustumCulled,true);
});

test('uma ave pode voltar após um quadro vazio e manter a ponta da asa no limite da tela',()=>{
  const {view,mesh,render}=setup();
  mesh.count=1;
  assert.equal(render(0,1.05),0);
  assert.equal(mesh.visible,false);
  view.end();
  assert.equal(mesh.visible,true);
  mesh.setMatrixAt(0,new THREE.Matrix4().makeTranslation(12,0,-10));
  mesh.instanceMatrix.needsUpdate=true;
  assert.equal(render(0,1.05),1);
  view.end();
  mesh.setMatrixAt(0,new THREE.Matrix4().makeTranslation(20,0,-10));
  mesh.instanceMatrix.needsUpdate=true;
  assert.equal(render(0,1.05),0);
});

test('troca de qualidade restaura a vegetação e ignora os lotes desativados',()=>{
  const {view,mesh,render}=setup();
  mesh.count=1;
  assert.equal(render(),0);
  view.end();
  mesh.count=3;
  assert.equal(render(),1);
  view.end();
  mesh.visible=false;
  view.begin({grassByIsland:new Map([[1,mesh]]),flowersByIsland:new Map()},null);
  view.end();
  assert.equal(mesh.visible,false);
  assert.equal(view.total,0);
});
