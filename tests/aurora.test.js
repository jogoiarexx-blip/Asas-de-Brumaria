import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from '../vendor/three.module.js';
import {AURORA_GATE,AURORA_HOME,AURORA_START,AURORA_EXIT,SHRINES,atGate,auroraRoute,readAurora} from '../src/systems/AuroraRoute.js';
import {IslandDetailStream} from '../src/world/IslandDetailStream.js';
import {CIRCUITS} from '../src/systems/TrainingConfig.js';
import {normalizeSave} from '../src/systems/SaveSystem.js';

function moduleURL(name,dependencies={}){
  const file=new URL('../src/world/'+name+'.js',import.meta.url);
  const source=readFileSync(file,'utf8').replace(/from '([^']+)'/g,(_,id)=>{
    const target=dependencies[id]??(id==='three'?new URL('../vendor/three.module.js',import.meta.url):new URL(id,file));
    return "from '"+target+"'";
  });
  return 'data:text/javascript;base64,'+Buffer.from(source).toString('base64');
}
const highlands=moduleURL('Highlands');
const {buildHighlands}=await import(highlands);
const {AuroraRegion}=await import(moduleURL('AuroraRegion',{'./Highlands.js':highlands}));
const world=()=>({obstacles:[],lanternGlow:{material:{map:null}},finishRock(){},cascades:{material:new THREE.MeshBasicMaterial({map:new THREE.Texture()})}});

function checkFlight(path,obstacles){
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i];
    const length=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z));
    for(let j=0;j<=length;j++){
      const t=j/length,x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t,z=a.z+(b.z-a.z)*t;
      const hit=obstacles.find(o=>y>=o.bottom-1.65&&y<=o.top+1.65&&(o.x-x)**2+(o.z-z)**2<(o.radius+1.15)**2);
      assert.ok(!hit,'Rota bloqueada em '+[x,y,z].map(Math.round));
    }
  }
}

test('picos do arquipélago deixam espaço para todos os circuitos e o novo portal',()=>{
  const w=world(),root=new THREE.Group();
  buildHighlands(w,root,AURORA_GATE);
  assert.equal(root.children.filter(m=>m.name==='Cordilheira das Brumas').length,2);
  for(const {checkpoints} of Object.values(CIRCUITS))
    checkFlight(checkpoints.map(([x,y,z])=>({x,y,z})),w.obstacles);
  checkFlight([{x:0,y:48,z:0},AURORA_GATE,AURORA_HOME],w.obstacles);
  assert.ok(atGate(AURORA_GATE,AURORA_GATE));
  assert.ok(!atGate(AURORA_HOME,AURORA_GATE)&&!atGate(AURORA_START,AURORA_EXIT));
  assert.ok(!atGate({...AURORA_GATE,y:65},AURORA_GATE));
});

test('todos os santuários são alcançáveis, premiam uma vez e a viagem limpa somente os recursos do mapa',async()=>{
  const scene=new THREE.Scene(),w=world(),initial={type:'ilha'};
  w.obstacles.push(initial);
  const found=readAurora(null);
  for(let visit=0;visit<3;visit++){
    let frames=0;
    const zone=new AuroraRegion(scene,w,found);
    await zone.build(async()=>{frames++;});
    assert.equal(frames,4);
    checkFlight([AURORA_START,...SHRINES,AURORA_EXIT],zone.obstacles);
    let rewards=0;
    for(const p of SHRINES){
      if(zone.update(1,{...p}))rewards++;
      assert.equal(zone.update(2,{...p}),null);
    }
    assert.equal(rewards,visit===0?3:0);
    assert.equal(zone.route.point,AURORA_EXIT);
    zone.unload();
    assert.deepEqual(w.obstacles,[initial]);
    assert.equal(scene.children.length,0);
  }
});

test('saves antigos e parciais escolhem o próximo cristal sem perder a rota de volta',()=>{
  const data={version:1,mission:{},progression:{}};
  assert.deepEqual(normalizeSave(data).aurora,[false,false,false]);
  const found=normalizeSave({...data,aurora:[true,'true',false,true]}).aurora;
  assert.deepEqual(found,[true,false,false]);
  assert.equal(auroraRoute(found,false).point,SHRINES[1]);
  assert.equal(auroraRoute(found,true).point,AURORA_EXIT);
});

test('a saída das ilhas descarta tarefas e lotes parciais sem duplicar a liberação',()=>{
  const island={name:'A',x:0,z:0,r:20},disposed=[];
  const stream=new IslandDetailStream([island],{dispose:(_,phase)=>disposed.push(phase)});
  stream.markReady('A',['coast','grass']);
  stream.plan({x:0,z:0},'quality');
  assert.ok(stream.pending);
  stream.leaveArchipelago();stream.leaveArchipelago();
  assert.deepEqual(disposed,['coast','grass']);
  assert.equal(stream.pending+stream.residentCount,0);
  stream.plan({x:0,z:0},'quality');
  assert.equal(stream.pending,4);
});
