import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.js';
import {installShadowGeometry} from '../src/systems/ShadowGeometry.js';
import {TerrainOcclusion} from '../src/world/TerrainOcclusion.js';
import {budgetTerrainLevels} from '../src/world/TerrainTextureLOD.js';

test('o detalhe distante reutiliza vértices e restaura a malha compartilhada após cada passe',()=>{
  const geometry=new THREE.SphereGeometry(1,240,160);
  const pos=geometry.attributes.position,full=geometry.index.count;
  geometry.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(new Uint16Array(pos.count*4),4));
  geometry.setAttribute('skinWeight',new THREE.Float32BufferAttribute(new Float32Array(pos.count*4),4));
  const hero=new THREE.SkinnedMesh(geometry),rider=new THREE.SkinnedMesh(geometry);
  installShadowGeometry(hero,'hero');
  const packed=geometry.index;
  installShadowGeometry(rider,'hero');
  assert.equal(packed,geometry.index);
  assert.equal(geometry.attributes.position,pos);
  const camera=new THREE.PerspectiveCamera(60,1,.1,500);
  camera.userData.flightBudget={saved:0};
  const render=(mesh,z)=>{
    camera.position.z=z;camera.updateMatrixWorld();
    mesh.onBeforeRender(null,null,camera,geometry);
    const {start,count}=geometry.drawRange;
    mesh.onAfterRender(null,null,camera,geometry);
    assert.deepEqual(geometry.drawRange,{start:0,count:full});
    return {start,count};
  };
  const far=render(hero,90);
  assert.ok(far.start>full&&far.count<full*.85);
  assert.equal(camera.userData.flightBudget.saved,(full-far.count)/3);
  assert.equal(render(rider,2).count,full);
  assert.equal(render(hero,2).count,full);
  rider.onBeforeShadow(null,rider,camera,camera,geometry);
  assert.equal(geometry.drawRange.start,full);
  assert.equal(geometry.drawRange.count+full,far.start);
  rider.onAfterShadow(null,rider,camera,camera,geometry);
  assert.equal(geometry.drawRange.count,full);
  for(const i of packed.array)assert.ok(i<pos.count);
});

test('a oclusão exige cobertura total e não esconde alvos acima da crista ou na lateral',()=>{
  const geo=new THREE.PlaneGeometry(192,192,48,48).rotateX(-Math.PI/2);
  const p=geo.attributes.position;
  for(let i=0;i<p.count;i++)p.setY(i,Math.abs(p.getX(i))<19&&Math.abs(p.getZ(i))<35?45:0);
  const ridge=new TerrainOcclusion(geo,0,0,96);
  const eye={x:-110,y:12,z:0};
  const target=(x,y,z)=>new THREE.Box3(new THREE.Vector3(x-4,0,-z),new THREE.Vector3(x+4,y,z));
  assert.ok(ridge.hides(eye,target(100,14,4)));
  assert.ok(ridge.hides({...eye,x:110},target(-100,14,4)));
  assert.equal(ridge.hides(eye,target(100,14,90)),false);
  assert.equal(ridge.hides(eye,target(100,120,4)),false);
  assert.equal(ridge.hides({...eye,y:150},target(100,14,4)),false);
  assert.equal(ridge.hides(eye,target(-60,14,4)),false);
  assert.equal(ridge.hides(eye,target(-103,14,4)),false);
  assert.equal(ridge.hides({x:0,y:12,z:-110},target(0,14,3)),true);
});

test('o orçamento de terreno prioriza a costa próxima e conta texturas compartilhadas só uma vez',()=>{
  const records=new Map(['ash','ash','stone','beach','meadow','crystal'].map((kind,name)=>[name,{kind}]));
  for(const quality of ['economy','balanced','quality']){
    const items=Array.from(records.keys(),name=>({island:{name},level:quality==='quality'?'desktop':'mobile'}));
    const {planned,limit}=budgetTerrainLevels(items,quality,records,5);
    assert.ok(planned<=limit);
    assert.equal(items[0].level,quality==='quality'?'desktop':'mobile');
    assert.equal(items[1].level,items[0].level);
    assert.equal(items[2].level,'mobile');
    assert.equal(items.at(-1).level,quality==='quality'?'mobile':'low');
    assert.equal(planned,({economy:13,balanced:21,quality:53})[quality]*4/3);
  }
});
