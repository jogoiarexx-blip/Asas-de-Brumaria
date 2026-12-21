import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.js';
import {ShadowCadence,islandDetail,islandRanges} from '../src/world/RenderBudget.js';
import {installShadowGeometry} from '../src/systems/ShadowGeometry.js';

test('a sombra simplificada mantém pose, índice original e variantes compartilhadas',()=>{
  const geometry=new THREE.SphereGeometry(1,180,96);
  const mesh=new THREE.SkinnedMesh(geometry),rider=new THREE.SkinnedMesh(geometry);
  const original=geometry.index.array.slice(),position=geometry.attributes.position;
  installShadowGeometry(mesh);
  const packed=geometry.index;
  installShadowGeometry(mesh);
  installShadowGeometry(rider);
  assert.equal(geometry.index,packed);
  assert.equal(geometry.attributes.position,position);
  assert.deepEqual(packed.array.subarray(0,original.length),original);
  for(const actor of [mesh,rider,mesh]){
    actor.onBeforeShadow(null,actor,null,null,geometry);
    const {start,count}=geometry.drawRange;
    assert.equal(start,original.length);
    assert.ok(count>0&&count<original.length*.6);
    assert.equal(count%3,0);
    assert.equal(start+count,packed.count);
    for(let i=start;i<packed.count;i++)assert.ok(packed.array[i]<position.count);
    actor.onAfterShadow(null,actor,null,null,geometry);
    assert.deepEqual(geometry.drawRange,{start:0,count:original.length});
  }
});

test('geometria pequena, recortada ou com grupos preserva o desenho original',()=>{
  for(const geo of [new THREE.SphereGeometry(),new THREE.SphereGeometry(1,120,80),new THREE.BoxGeometry(1,1,1,50,50,50)]){
    if(geo.attributes.position.count>1000&&!geo.groups.length)geo.setDrawRange(0,9000);
    const actor=new THREE.SkinnedMesh(geo),index=geo.index,fn=actor.onBeforeShadow;
    installShadowGeometry(actor);
    assert.equal(geo.index,index);assert.equal(actor.onBeforeShadow,fn);
  }
});

test('iluminação atualiza ao cruzar o portal e reaproveita o mapa em pausa',()=>{
  const budget=new ShadowCadence(),focus={x:0,y:0,z:0};
  const refresh=(dt,tier='balanced',active=true,paused=false)=>budget.refresh(focus,dt,tier,active,paused);
  assert.equal(refresh(0),true);
  assert.equal(refresh(1/60),false);
  assert.equal(refresh(1/60),true);
  assert.equal(refresh(1/20),true);
  assert.equal(refresh(.5,'balanced',true,true),false);
  focus.x=800;
  assert.equal(refresh(.001),true);
  assert.equal(refresh(1/144,'quality'),true);
  assert.equal(refresh(.2,'quality',true,true),false);
  assert.equal(refresh(2,'economy',false),false);
  assert.equal(refresh(0),true);
});

test('as três distâncias das ilhas reutilizam os vértices e fecham a costa',()=>{
  const indices=Array(84*27*6).fill(0);
  const ranges=islandRanges(indices,84,27);
  assert.deepEqual(ranges.map(r=>r.count/3),[4536,2268,504]);
  for(const range of ranges.slice(1)){
    const group=indices.slice(range.start,range.start+range.count);
    assert.equal(Math.max(...group),85*28-1);
    assert.ok(group.every(n=>Number.isInteger(n)&&n>=0));
    assert.ok(group.includes(27*85));
  }
  assert.equal(islandDetail(165,'balanced',0),0);
  assert.equal(islandDetail(165,'balanced',1),1);
  assert.equal(islandDetail(400,'balanced',1),1);
  assert.equal(islandDetail(400,'balanced',2),2);
  assert.equal(islandDetail(400,'economy'),2);
  assert.equal(islandDetail(400,'quality'),1);
  assert.equal(islandDetail(0,'economy',2),0);
});
