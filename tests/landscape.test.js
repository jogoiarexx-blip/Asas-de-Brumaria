import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from '../vendor/three.module.js';

// Resolve the same local Three.js as the browser import map without npm.
async function worldModule(file){
  const url=new URL('../src/world/'+file+'.js',import.meta.url);
  const source=readFileSync(url,'utf8').replace("from 'three'",`from '${new URL('../vendor/three.module.js',import.meta.url)}'`)
    .replace("from './TerrainTextureLOD.js'",`from '${new URL('./TerrainTextureLOD.js',url)}'`);
  return import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
}
const {bakeShoals,bakeRipples,rockFinish}=await worldModule('Landscape');
const {TerrainTextureManager,textureFile}=await worldModule('TerrainTextureManager');

test('one low rock upload survives island LOD changes and cliff disposal',async()=>{
  const requests=[],uploads=[];
  const loader={async loadAsync(url){requests.push(url);return new THREE.Texture();}};
  const manager=new TerrainTextureManager({initTexture:t=>uploads.push(t)},{loader,idle:queueMicrotask});
  const rockMap=manager.sharedPreview('crystal');
  assert.equal(manager.sharedPreview('crystal'),rockMap);
  const cliff=rockFinish(new THREE.MeshLambertMaterial(),{rockMap,surfaceDetail:{value:1}});
  const shader={uniforms:{},vertexShader:'',fragmentShader:''};
  cliff.onBeforeCompile(shader);
  assert.equal(shader.uniforms.uStrata,rockMap);
  const island={name:'Cristais',x:0,z:0,r:45},terrain=new THREE.MeshLambertMaterial();
  manager.register('crystal',terrain,island);
  assert.equal(requests.length,0);
  const focus=async x=>{
    manager.updateFocus({x,z:0},[island]);
    for(let n=0;n<12&&manager.busy;n++)await new Promise(resolve=>setImmediate(resolve));
    assert.equal(manager.busy,false);
  };
  await focus(550);
  const low=manager.loading.get(textureFile('crystal','diff','low'));
  assert.ok(low?.isTexture);
  assert.equal(low,terrain.map);
  assert.equal(low,rockMap.value);
  let disposed=false;
  low.addEventListener('dispose',()=>{disposed=true;});
  await focus(0);
  assert.notEqual(terrain.map,low);
  cliff.dispose();
  manager._pruneUnused();
  await focus(550);
  assert.equal(disposed,false);
  assert.equal(terrain.map,low);
  assert.equal(uploads.filter(t=>t===low).length,1);
  assert.equal(requests.filter(url=>url.endsWith('_low.webp')).length,1);
});

test('shoals track the rotated ocean grid without increasing its triangle count',()=>{
  const sea=new THREE.PlaneGeometry(600,600,6,6);
  const triangles=sea.index.count;
  bakeShoals(sea,[{x:0,z:-100,r:40}]);
  assert.equal(sea.index.count,triangles);
  assert.equal(sea.attributes.shoal.getX(2*7+3),1);
  assert.equal(sea.attributes.shoal.getX(4*7+3),0);
  for(const depth of sea.attributes.shoal.array)assert.ok(depth>=0&&depth<=1);
});

test('ripple slopes reuse the original canvas and preserve its alpha channel',()=>{
  const size=96,pixels={data:new Uint8ClampedArray(size*size*4).fill(180)};
  let written,seed=13;
  const ctx={getImageData:()=>pixels,putImageData:image=>{written=image;}};
  bakeRipples(ctx,size,()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296));
  assert.equal(written,pixels);
  for(const channel of [0,2]){
    const values=pixels.data.filter((_,i)=>i%4===channel);
    assert.ok(new Set(values).size>30);
  }
  assert.ok(pixels.data.every((value,i)=>i%4!==3||value===180));
});
