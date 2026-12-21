import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {ExpeditionProgress,normalizeExpedition,MOUNTAIN_ENTRY} from '../src/systems/ExpeditionRules.js';
import {readGPUSettings,writeGPUSettings,chooseContextOptions} from '../src/systems/GPUSettings.js';

function stubThree(){
  let disposed=0;
  class Obj{constructor(){this.children=[];this.userData={};this.position={x:0,y:0,z:0,set(x,y,z){this.x=x;this.y=y;this.z=z;}};this.rotation={set(x,y,z){this.x=x;this.y=y;this.z=z;}};this.scale={set(){},setScalar(v){this.x=v;this.y=v;this.z=v;}};this.parent=null;}
    updateMatrix(){this.matrix={};}
    add(object){object.parent=this;this.children.push(object);}
    remove(object){this.children=this.children.filter(x=>x!==object);object.parent=null;}
    traverse(fn){fn(this);for(const child of this.children)child.traverse(fn);}}
  class Geometry{setAttribute(){}setIndex(){}computeVertexNormals(){}dispose(){disposed++;}}
  class Mesh extends Obj{constructor(geometry,material){super();this.geometry=geometry;this.material=material;}}
  class Instanced extends Mesh{constructor(geometry,material,max){super(geometry,material);this.maxCount=max;this.instanceMatrix={needsUpdate:false};this.count=max;this.matrices=[];}
    setMatrixAt(index,matrix){this.matrices[index]=matrix;}}
  class Material{constructor(options){Object.assign(this,options);if(typeof options?.color==='number')this.color=new Color(options.color);}dispose(){disposed++;}}
  class Attribute{constructor(buffer,count){this.buffer=buffer;this.count=count;}}
  class Color{constructor(hex){this.setHex(hex);}setHex(hex){this.r=((hex>>16)&255)/255;this.g=((hex>>8)&255)/255;this.b=(hex&255)/255;return this;}}
  return {THREE:{Group:Obj,Object3D:Obj,Mesh,InstancedMesh:Instanced,BufferGeometry:Geometry,Float32BufferAttribute:Attribute,Color,
    MeshLambertMaterial:Material,MeshStandardMaterial:Material,MeshBasicMaterial:Material,
    ConeGeometry:Geometry,CylinderGeometry:Geometry,BoxGeometry:Geometry,IcosahedronGeometry:Geometry,
    SphereGeometry:Geometry,PlaneGeometry:Geometry,TorusGeometry:Geometry,DoubleSide:2},get disposed(){return disposed;}};
}
async function moduleWithThree(stub){
 const url=new URL('../src/world/MountainRegion.js',import.meta.url);
 const rules=new URL('../src/systems/ExpeditionRules.js',import.meta.url).href;
 const aerial=new URL('../src/systems/AerialCombat.js',import.meta.url).href;
 const shipDamage=new URL('../src/systems/ShipDamage.js',import.meta.url).href;
 const bossMotion=new URL('../src/systems/BossMotion.js',import.meta.url).href;
 const bossTactics=new URL('../src/systems/BossTactics.js',import.meta.url).href;
 const shipSplash=new URL('../src/systems/ShipSplash.js',import.meta.url).href;
 let code=readFileSync(url,'utf8').replace("import * as THREE from 'three';",'const THREE=globalThis.__brumariaMockThree;');
 code=code.replace("from '../systems/ExpeditionRules.js'",`from '${rules}'`);
 code=code.replace("from '../systems/AerialCombat.js'",`from '${aerial}'`);
 code=code.replace("from '../systems/ShipDamage.js'",`from '${shipDamage}'`);
 code=code.replace("from '../systems/BossMotion.js'",`from '${bossMotion}'`);
 code=code.replace("from '../systems/BossTactics.js'",`from '${bossTactics}'`);
 code=code.replace("from '../systems/ShipSplash.js'",`from '${shipSplash}'`);
 code=code.replace("from './MountainCaves.js'",`from '${new URL('../src/world/MountainCaves.js',import.meta.url).href}'`);
 const batch=readFileSync(new URL('../src/utils/rigBatch.js',import.meta.url),'utf8')
   .replace("import * as THREE from 'three';",'const THREE=globalThis.__brumariaMockThree;');
 code=code.replace("from '../utils/rigBatch.js'",`from 'data:text/javascript;base64,${Buffer.from(batch).toString("base64")}'`);
 globalThis.__brumariaMockThree=stub;
 try{return await import('data:text/javascript,'+encodeURIComponent(code));}finally{delete globalThis.__brumariaMockThree;}
}
test('mapa das montanhas é construído sob demanda, com barcos e chefe, e pode ser descarregado',async()=>{
 const mock=stubThree(),{MountainRegion}=await moduleWithThree(mock.THREE);
 const scene=new mock.THREE.Group(),world={obstacles:[{type:'home'}],mountainRegion:null};
 const expedition=new ExpeditionProgress();
 const level=new MountainRegion(scene,world,expedition);world.mountainRegion=level;
 assert.equal(scene.children.length,1);assert.equal(level.boats.length,3);
 assert.equal(level.boss.visible,false);assert.equal(level.boats.filter(b=>b.visible).length,3);
 assert.ok(world.obstacles.length>1);assert.ok(level.heightAt(1042,3)>-2);
 assert.equal(level.heightAt(800,3),-2);
 assert.ok(level.root.name.includes('MONTANHAS'));
 level.update(.016,3);level.unload();
 assert.equal(scene.children.length,0);assert.equal(world.obstacles.length,1);
 assert.equal(world.mountainRegion,null);
 assert.ok(mock.disposed>0);
});
test('os barcos somem conforme são destruídos e chefe surge na segunda fase',async()=>{
 const mock=stubThree(),{MountainRegion}=await moduleWithThree(mock.THREE),scene=new mock.THREE.Group();
 const progress=new ExpeditionProgress(),level=new MountainRegion(scene,{obstacles:[],mountainRegion:null},progress);
 for(let i=0;i<3;i++){progress.hitBoat(i);progress.hitBoat(i);level.refresh();assert.equal(level.boats[i].visible,false);}
 assert.equal(progress.phase,'boss');assert.equal(level.boss.visible,true);
 for(let i=0;i<12;i++)progress.hitBoss();
 level.refresh();assert.equal(level.boss.visible,false);assert.equal(progress.phase,'return');
});
test('progresso da campanha independe do local e não se repete ao entregar a recompensa',()=>{
 const progress=new ExpeditionProgress({boatHealth:[0,0,0],bossHealth:0});
 progress.inRegion=true;
 const saved=JSON.parse(JSON.stringify(progress.snapshot()));
 const reopened=new ExpeditionProgress(saved);
 assert.equal(reopened.phase,'return');assert.equal(reopened.inRegion,true);
 assert.equal(reopened.completeReturn(),true);
 assert.equal(reopened.completeReturn(),false);
 assert.equal(new ExpeditionProgress(reopened.snapshot()).phase,'complete');
});
test('GPU permite salvar as preferências e recuperar o valor após recarregar',()=>{
 const values=new Map();const storage={setItem:(k,v)=>values.set(k,v),getItem:k=>values.get(k)};
 const saved={preference:'high-performance',resolution:.5,shadows:false,antialias:false};
 assert.equal(writeGPUSettings(saved,storage),true);
 assert.deepEqual(readGPUSettings(storage),saved);
 assert.deepEqual(chooseContextOptions(saved),{powerPreference:'high-performance',antialias:false});
});
test('interfaces exibem seletor GPU e direções de expedição',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 for(const id of ['gpu-panel','gpu-toggle','gpu-preference','gpu-resolution','gpu-shadows','gpu-antialias','mountain-status'])assert.ok(html.includes(`id="${id}"`),id);
 const game=readFileSync(new URL('../src/game/Game.js',import.meta.url),'utf8');
 assert.match(game,/this\.updateExpedition\(dt\)/);assert.match(game,/this\.mountain\.unload\(\)/);
 assert.match(game,/MOUNTAIN_ENTRY/);
});
test('barcos destruídos deixam de bloquear a área e mapa recarregado não duplica colisores',async()=>{
 const mock=stubThree(),{MountainRegion}=await moduleWithThree(mock.THREE);
 const root=new mock.THREE.Group();const world={obstacles:[],mountainRegion:null},progress=new ExpeditionProgress();
 let region=new MountainRegion(root,world,progress);world.mountainRegion=region;
 const old=world.obstacles.length;
 assert.ok(old>3);
 progress.hitBoat(0);progress.hitBoat(0);region.refresh();
 assert.equal(region.boatObstacles[0].bottom,region.boatObstacles[0].top);
 region.unload();assert.equal(world.obstacles.length,0);
 region=new MountainRegion(root,world,progress);world.mountainRegion=region;
 assert.equal(world.obstacles.length,old);assert.equal(region.boats[0].visible,false);
 region.unload();assert.equal(world.obstacles.length,0);
});
test('aproximação a pé não busca o módulo completo das montanhas',async()=>{
 const {shouldLoadMountain,shouldEnterMountain,MOUNTAIN_PORTAL}=await import('../src/systems/ExpeditionRules.js');
 assert.equal(shouldLoadMountain({x:329,y:3,z:MOUNTAIN_PORTAL.z},true),false);
 assert.equal(shouldLoadMountain({x:329,y:53,z:MOUNTAIN_PORTAL.z},false),false);
 assert.equal(shouldEnterMountain({x:370,y:20,z:300},true),false);
});
test('progresso de campanha permanece opcional para saves antigos',async()=>{
 const {normalizeSave}=await import('../src/systems/SaveSystem.js');
 const sample={version:1,mission:{stage:3},progression:{species:'nimbo'},player:{x:10,y:10,z:10}};
 const old=normalizeSave(sample);assert.equal(old.expedition.phase,'boats');
 const newer=normalizeSave({...sample,expedition:{boatHealth:[0,0,0],bossHealth:3,phase:'boss',inRegion:true},player:{x:1120,y:80,z:0,mounted:true}});
 assert.equal(newer.expedition.phase,'boss');assert.equal(newer.player.x,1120);
});

test('montanhas usam apenas um draw call de rochas instanciadas com colisores preservados',async()=>{
 const mock=stubThree(),{MountainRegion}=await moduleWithThree(mock.THREE);
 const level=new MountainRegion(new mock.THREE.Group(),{obstacles:[],mountainRegion:null},new ExpeditionProgress());
 assert.equal(typeof level.rocksMesh.setMatrixAt,'function');
 assert.ok(level.rocksMesh.count>0&&level.rocksMesh.count<=14);
 assert.equal(level.obstacles.filter(o=>o.type==='mountain-rock').length,level.rocksMesh.count);
 level.unload();
});
test('aviso do dragão gigante só aparece na fase do chefe e barcos danificados alteram velas',async()=>{
 const mock=stubThree(),{MountainRegion}=await moduleWithThree(mock.THREE);
 const progress=new ExpeditionProgress();
 const level=new MountainRegion(new mock.THREE.Group(),{obstacles:[],mountainRegion:null},progress);
 level.setBossWarning(true);assert.equal(level.bossWarningRing.visible,false);
 progress.hitBoat(0);level.refresh();
 assert.ok(level.boatSails[0].scale !== undefined);
 for(let i=0;i<3;i++)while(progress.boatHealth[i]>0)progress.hitBoat(i);
 level.refresh();level.setBossWarning(true);assert.equal(level.bossWarningRing.visible,true);
 level.setBossWarning(false);assert.equal(level.bossWarningRing.visible,false);
 level.unload();
});
test('descarga do mapa libera geometria e material compartilhados apenas uma vez',async()=>{
 const mock=stubThree(),{MountainRegion}=await moduleWithThree(mock.THREE);
 const level=new MountainRegion(new mock.THREE.Group(),{obstacles:[],mountainRegion:null},new ExpeditionProgress());
 const resources=new Set();
 level.root.traverse(obj=>{
   if(obj.geometry)resources.add(obj.geometry);
   const mats=obj.material?Array.isArray(obj.material)?obj.material:[obj.material]:[];
   mats.forEach(material=>resources.add(material));
 });
 let disposed=0;
 for(const resource of resources){
   resource.dispose=()=>{disposed++;};
 }
 level.unload();
 assert.equal(disposed,resources.size,'material ou geometria compartilhada foi descartada repetidamente');
});
test('um barco destruído afunda durante a batalha e não reaparece após recarregar o mapa',async()=>{
 const mock=stubThree(),{MountainRegion}=await moduleWithThree(mock.THREE);
 const scene=new mock.THREE.Group(),world={obstacles:[],mountainRegion:null};
 const progress=new ExpeditionProgress();
 let region=new MountainRegion(scene,world,progress);
 progress.hitBoat(0);const result=progress.hitBoat(0);
 region.notifyBoatHit(0,result);region.refresh();region.update(.05,3);
 assert.equal(region.boats[0].visible,true,'casco deve afundar gradualmente');
 assert.equal(region.boatDebrisMesh.visible,true);
 const y=region.boats[0].position.y;
 for(let i=0;i<70;i++)region.update(.05,3+i*.05);
 assert.equal(region.boats[0].visible,false);
 assert.ok(region.boats[0].position.y<y);
 assert.equal(region.boatDebrisMesh.visible,false);
 region.unload();
 region=new MountainRegion(scene,world,new ExpeditionProgress(progress.snapshot()));
 region.update(.016,8);
 assert.equal(region.boats[0].visible,false);
 assert.equal(region.boatDebrisMesh.visible,false,'partida carregada não repete destroços');
 region.unload();
});

test('naufrágio mostra uma onda na água e libera os recursos no unload',async()=>{
 const mock=stubThree(),{MountainRegion}=await moduleWithThree(mock.THREE);
 const scene=new mock.THREE.Group(),world={obstacles:[],mountainRegion:null};
 const progress=new ExpeditionProgress(),region=new MountainRegion(scene,world,progress);
 assert.equal(region.boatRipples.length,3);
 assert.equal(region.boatRipples.some(w=>w.visible),false);
 progress.hitBoat(1);const sunk=progress.hitBoat(1);
 region.notifyBoatHit(1,sunk);region.refresh();
 for(let t=0;t<55;t++)region.update(.05,3+t*.05,{x:1060,y:83,z:65});
 assert.equal(region.boatRipples[1].visible,true,'a onda deve aparecer na água após afundamento');
 assert.ok(region.boatRipples[1].material.opacity>0);
 for(let t=0;t<36;t++)region.update(.05,6+t*.05,{x:1070,y:83,z:65});
 assert.equal(region.boatRipples[1].visible,false,'onda é temporária');
 region.unload();assert.equal(scene.children.length,0);assert.equal(world.obstacles.length,0);
});

test('partidas salvas com barcos destruídos não reativam ondas',async()=>{
 const mock=stubThree(),{MountainRegion}=await moduleWithThree(mock.THREE);
 const progress=new ExpeditionProgress({boatHealth:[0,2,0],bossHealth:12});
 const level=new MountainRegion(new mock.THREE.Group(),{obstacles:[],mountainRegion:null},progress);
 for(let i=0;i<90;i++)level.update(.05,i*.05);
 assert.ok(level.boatRippleAges.every(v=>v===null));
 assert.ok(level.boatRipples.every(v=>v.visible===false));
 level.unload();
});
