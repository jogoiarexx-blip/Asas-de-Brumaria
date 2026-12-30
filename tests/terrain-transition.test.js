import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from '../vendor/three.module.js';

const url=new URL('../src/world/TerrainTextureManager.js',import.meta.url);
const source=readFileSync(url,'utf8').replace("from 'three'",`from '${new URL('../vendor/three.module.js',import.meta.url)}'`)
  .replace("from './TerrainTextureLOD.js'",`from '${new URL('./TerrainTextureLOD.js',url)}'`);
const {TerrainTextureManager,createTerrainLoader}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const island={name:'Refúgio',x:0,z:0,r:80};
const settle=()=>new Promise(resolve=>setImmediate(resolve));

function fixture(){
  const idle=[],uploads=[],loads=[],disposed=[];
  const manager=new TerrainTextureManager({initTexture:t=>uploads.push(t.name)},{
    idle:fn=>idle.push(fn),
    loader:{async loadAsync(name){
      loads.push(name);
      const t=new THREE.Texture({width:name.endsWith('_low.webp')?512:2048});
      t.name=name;
      t.addEventListener('dispose',()=>disposed.push(name));
      return t;
    }}
  });
  const material=new THREE.MeshStandardMaterial();
  manager.register('meadow',material,island);
  manager.setQuality('quality');
  const focus=()=>manager.updateFocus(island,[island]);
  const drain=async()=>{
    for(let i=0;i<50;i++){
      await settle();
      if(idle.length)idle.shift()();
      else if(!manager.busy)return;
    }
    assert.fail('Fila não esvaziou');
  };
  return {manager,material,idle,uploads,loads,disposed,focus,drain};
}

test('o portal libera o par 2K, conserva a rocha compartilhada e retoma sem duplicar URLs',async()=>{
  const {manager:m,material,uploads,loads,disposed,focus,drain}=fixture();
  const rock=m.sharedPreview('crystal');
  focus();focus();focus();
  await drain();
  const shared=rock.value;
  assert.notEqual(shared,m.placeholder);
  assert.equal(material.map.image.width,2048);
  assert.equal(material.normalMap.image.width,2048);
  assert.equal(new Set(loads).size,loads.length);
  m.suspendIslands();m.suspendIslands();
  assert.equal(m.loading.size,1);
  assert.equal(rock.value,shared);
  assert.equal(material.normalMap,m.neutralNormal);
  assert.equal(disposed.filter(x=>x.endsWith('_desktop.webp')).length,2);
  const count=uploads.length;
  m.setQuality('balanced');focus();m.prefetchAhead(island);
  await drain();
  assert.equal(uploads.length,count);
  assert.equal(m.focus,null);
  m.resumeIslands(island,[island]);
  await drain();
  assert.match(material.map.name,/_mobile.webp$/);
  assert.equal(rock.value,shared);
  assert.equal(loads.filter(x=>x.includes('crystal')).length,1);
});

test('troca antes do envio cancela a tarefa ociosa e permite retorno imediato',async()=>{
  const {manager:m,uploads,disposed,focus,drain}=fixture();
  focus();await settle();
  assert.ok(m.pendingWarm);
  m.suspendIslands();
  assert.equal(disposed.length,1);
  m.resumeIslands(island,[island]);
  await drain();
  assert.equal(uploads.filter(x=>x.endsWith('_low.webp')).length,1);
  assert.equal(m.stats.discarded,1);
  assert.equal(m.stats.uploads,3);
});

test('uma decodificação atrasada é descartada antes da GPU',async()=>{
  const {manager:m,uploads,disposed,focus,drain}=fixture();
  focus();m.suspendIslands();
  await drain();
  assert.equal(disposed.length,1);
  assert.equal(uploads.length,0);
  assert.equal(m.stats.discarded,1);
});

test('cada bitmap privado é fechado uma vez e bitmaps compartilhados continuam válidos',async t=>{
  const original=globalThis.createImageBitmap,cache=THREE.Cache.enabled;
  t.after(()=>{
    THREE.Cache.enabled=cache;
    if(original===undefined)delete globalThis.createImageBitmap;
    else globalThis.createImageBitmap=original;
  });
  globalThis.createImageBitmap=()=>{};
  let closed=0;
  t.mock.method(THREE.ImageBitmapLoader.prototype,'loadAsync',async()=>({close(){closed++;}}));
  const loader=createTerrainLoader();
  THREE.Cache.enabled=false;
  const owned=await loader.loadAsync('owned');
  owned.dispose();owned.dispose();
  assert.equal(closed,1);
  THREE.Cache.enabled=true;
  const shared=await loader.loadAsync('shared');
  shared.dispose();
  assert.equal(closed,1);
});
