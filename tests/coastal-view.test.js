import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.js';
import {OceanTiles,behindCabin} from '../src/world/CoastalView.js';

function setup(w=128,h=128){
  const geo=new THREE.PlaneGeometry(3400,3400,w,h);
  const water=new THREE.Mesh(geo);
  water.rotation.x=-Math.PI/2;
  water.position.y=-.9;
  const original=geo.index.array.slice();
  return {geo,original,tiles:new OceanTiles(THREE,water)};
}

test('o oceano preserva a topologia, inclusive bordas parciais e a altura das ondas',()=>{
  for(const [w,h] of [[128,128],[19,25]]){
    const {geo,original,tiles}=setup(w,h);
    const used=new Set(),p=geo.attributes.position;
    for(const {box,indices} of tiles.tiles){
      for(let i=0;i<indices.length;i+=6){
        const first=indices[i];
        assert.ok(!used.has(first));used.add(first);
        const start=6*(first-Math.floor(first/(w+1)));
        assert.deepEqual(indices.subarray(i,i+6),original.subarray(start,start+6));
        for(const j of [indices[i],indices[i+5],indices[i+2],indices[i+4]]){
          const x=p.getX(j),z=-p.getY(j);
          for(const y of [-1.104,-.696])assert.ok(box.containsPoint(new THREE.Vector3(x,y,z)));
        }
      }
    }
    assert.equal(used.size,w*h);
  }
});

test('a câmera gira e recupera o horizonte sem recriar índices nem reenviar setores inalterados',()=>{
  const {geo,tiles}=setup(),index=geo.index;
  const cam=new THREE.PerspectiveCamera(67,16/9,.15,1600);
  cam.position.set(0,41,69);
  const turn=(y,z)=>{
    cam.lookAt(0,y,z);cam.updateMatrixWorld();
    const matrix=new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
    tiles.update(new THREE.Frustum().setFromProjectionMatrix(matrix));
  };
  turn(18,138);
  const count=geo.drawRange.count,version=index.version;
  assert.equal(tiles.tiles.length,256);
  assert.ok(tiles.active>0&&tiles.active<128);
  assert.equal(count,tiles.active*8*8*6);
  const first=index.array.slice(0,count);
  turn(18,138);
  assert.equal(index.version,version);
  turn(18,0);assert.notDeepEqual(index.array.slice(0,count),first);
  turn(190,69);assert.equal(geo.drawRange.count,0);
  turn(18,138);
  assert.equal(geo.index,index);
  assert.equal(geo.drawRange.count,count);
  assert.deepEqual(index.array.slice(0,count),first);
});

test('as casas só cobrem objetos inteiros, fora da parede e atrás dela',()=>{
  const box=(x,y,z,r)=>new THREE.Box3(new THREE.Vector3(x-r,y-r,z-r),new THREE.Vector3(x+r,y+r,z+r));
  const wall=box(0,3,0,2),small=box(0,3,9,1);
  const eye={x:0,y:3,z:-8};
  assert.ok(behindCabin(eye,small,wall));
  assert.ok(behindCabin({x:10,y:3,z:0},box(-8,3,0,1),wall));
  assert.ok(behindCabin({x:0,y:3,z:10},box(0,3,-9,1),wall));
  assert.equal(behindCabin(eye,box(0,3,-5,1),wall),false);
  assert.equal(behindCabin(eye,box(4,3,9,1),wall),false);
  assert.equal(behindCabin(eye,box(0,7,9,1),wall),false);
  assert.equal(behindCabin({x:0,y:3,z:0},small,wall),false);
  assert.equal(behindCabin(eye,box(0,3,0,1),wall),false);
});
