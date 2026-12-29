import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from '../vendor/three.module.js';

async function load(file){
  const url=new URL('../src/'+file+'.js',import.meta.url);
  const source=readFileSync(url,'utf8').replace(/from '([^']+)'/g,(_,id)=>{
    const module=id==='three'?new URL('../vendor/three.module.js',import.meta.url):new URL(id,url);
    return "from '"+module+"'";
  });
  return import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
}
const {Effects}=await load('systems/Effects');
const {FlightTrails}=await load('world/FlightTrails');
function view(yaw=0){
  const camera=new THREE.PerspectiveCamera(90,1,1,100);
  camera.rotation.y=yaw;
  camera.updateMatrixWorld();
  return new THREE.Frustum().setFromProjectionMatrix(
    new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
}

test('a câmera seleciona partículas sem destruir as que podem voltar no modo foto',()=>{
  const effects=new Effects(new THREE.Scene()),front=view();
  const {mesh,particles}=effects.buckets.impact;
  effects.burst(new THREE.Vector3(0,0,10),'impact',12);
  effects.prepare(front);
  assert.equal(mesh.instanceMatrix.version,0);
  assert.equal(mesh.visible,false);
  effects.burst(new THREE.Vector3(0,0,-10),'impact',7);
  effects.prepare(front);
  assert.equal(mesh.count,7);
  assert.deepEqual(mesh.instanceMatrix.updateRanges,[{start:0,count:7*16}]);
  assert.equal(mesh.instanceMatrix.array[14],-10);
  effects.prepare(view(Math.PI));
  assert.equal(mesh.count,12);
  assert.equal(mesh.instanceMatrix.array[14],10);
  assert.deepEqual(mesh.instanceMatrix.updateRanges,[{start:0,count:12*16}]);
  assert.equal(particles.length,19);
  effects.update(1.1);
  effects.prepare(front);
  assert.equal(mesh.visible,false);
  assert.equal(particles.length,0);
});

test('a borda do enquadramento considera o tamanho e a qualidade limita o lote',()=>{
  const effects=new Effects(new THREE.Scene()),front=view();
  const {mesh,particles}=effects.buckets.fire;
  effects.setQuality('quality');
  effects.burst(new THREE.Vector3(10.1,0,-10),'fire',99);
  effects.prepare(front);
  assert.equal(mesh.count,60);
  effects.setQuality('economy');
  effects.prepare(front);
  assert.equal(mesh.count,14);
  for(const p of particles)p.position.x=15;
  effects.prepare(front);
  assert.equal(mesh.count,0);
  assert.equal(mesh.instanceMatrix.updateRanges.length,0);
  effects.prepare(front);
  assert.equal(mesh.instanceMatrix.version,2);
});

test('limpar viagem devolve os slots e descartar libera cada lote instanciado',()=>{
  const scene=new THREE.Scene(),effects=new Effects(scene);
  const at=new THREE.Vector3(0,0,-30),front=view();
  const slots=new Set(effects.batches.flatMap(b=>b.pool.free));
  let released=0;
  for(const {mesh} of effects.batches)mesh.addEventListener('dispose',()=>released++);
  for(let i=0;i<2000;i++){
    effects.burst(at,'impact',15);
    if(i%8===0)effects.pulse(at);
    effects.update(1/30);
    effects.prepare(front);
    if(i%39===0)effects.clear();
  }
  effects.clear();
  assert.equal(effects.pulseRing.visible,false);
  for(const {mesh,pool} of effects.batches){
    assert.equal(mesh.count,0);
    assert.equal(pool.active.length,0);
    assert.equal(pool.free.length,pool.capacity);
    for(const slot of pool.free)assert.ok(slots.delete(slot));
  }
  assert.equal(slots.size,0);
  effects.dispose();
  assert.equal(released,5);
  assert.equal(scene.children.length,0);
});

test('rastro e corrente de ar limpam o estado do mapa anterior',()=>{
  const trails=new FlightTrails(new THREE.Scene());
  const dragon={group:{position:new THREE.Vector3(180,0,-120)},riding:false};
  Object.assign(trails.slots[0],{age:0,life:.5,foam:true,x:1,z:1,yaw:0,vx:0,vz:0,width:1,length:1});
  trails.remaining=.5;
  trails.update(.01,1,dragon,'balanced');
  assert.equal(trails.wind.visible,true);
  assert.equal(trails.spray.count,1);
  assert.deepEqual(trails.spray.instanceMatrix.updateRanges,[{start:0,count:16}]);
  trails.clear();
  assert.equal(trails.remaining,0);
  assert.equal(trails.slots[0].life,0);
  assert.equal(trails.spray.visible||trails.wind.visible,false);
});
