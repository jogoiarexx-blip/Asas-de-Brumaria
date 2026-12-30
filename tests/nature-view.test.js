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

function cameraFrustum(yaw){
  const camera=new THREE.PerspectiveCamera(90,1,1,100);
  camera.rotation.y=yaw;
  camera.updateMatrixWorld();
  return new THREE.Frustum().setFromProjectionMatrix(
    new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
}

test('câmera parada reaproveita o lote até mudar a pose, cor, qualidade ou enquadramento',()=>{
  const {view,mesh}=setup();
  const world={birdMesh:mesh,grassByIsland:new Map(),flowersByIsland:new Map()};
  const front=cameraFrustum(0),back=cameraFrustum(Math.PI);
  view.begin(world,front,1);
  assert.equal(view.drawn,1);
  const version=mesh.instanceMatrix.version;
  view.begin(world,front,1);
  assert.equal(view.reused,3);
  assert.equal(mesh.instanceMatrix.version,version);
  view.end();
  mesh.setColorAt(1,new THREE.Color(.25,0,0));
  mesh.instanceColor.needsUpdate=true;
  view.begin(world,front,1);
  assert.equal(view.reused,0);
  assert.equal(mesh.instanceColor.array[0],.25);
  view.end();
  mesh.setMatrixAt(0,new THREE.Matrix4().makeTranslation(1,0,-15));
  mesh.instanceMatrix.needsUpdate=true;
  view.begin(world,front,1);
  assert.equal(view.drawn,2);
  view.end();
  mesh.count=1;
  view.begin(world,front,1);
  assert.equal(view.drawn,1);
  assert.equal(view.reused,0);
  view.end();
  mesh.visible=false;
  view.begin(world,back,2);
  mesh.visible=true;
  view.begin(world,back,2);
  assert.equal(view.drawn,0);
  assert.equal(view.reused,0);
  view.begin(world,back,2);
  assert.equal(view.reused,1);
  assert.equal(mesh.visible,false);
  view.end();
  assert.equal(mesh.visible,true);
});

test('a prioridade do último plano mantém a seleção do Three.js durante uma volta completa',()=>{
  const {view,mesh}=setup();
  let checks=0;
  const reference=new THREE.Sphere(new THREE.Vector3(),1);
  for(let i=0;i<=72;i++){
    const frustum=cameraFrustum(i*Math.PI/36);
    const expected=[10,-10,20].filter(z=>{
      reference.center.z=z;
      return frustum.intersectsSphere(reference);
    });
    for(const plane of frustum.planes){
      const distance=plane.distanceToPoint.bind(plane);
      plane.distanceToPoint=p=>{checks++;return distance(p);};
    }
    view.select(mesh,frustum,0);
    assert.deepEqual(Array.from({length:mesh.count},(_,k)=>mesh.instanceMatrix.array[k*16+14]),expected);
    view.end();
  }
  assert.ok(checks<73*3*6);
});
