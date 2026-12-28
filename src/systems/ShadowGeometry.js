import {compactSkin,installCameraDetail} from './SkinDetail.js';
// Keep a small second index range in the same GPU buffer. Each representative
// is an original vertex, so the shadow follows the rig without a second skeleton.
// A weak cache also covers the hero's shared standing and mounted geometry.
const ranges=new WeakMap(),installed=new WeakSet();

function makeRange(geo,kind){
  const index=geo.index,position=geo.attributes.position;
  if(!index||!index.array||!position||index.count<24000||index.count%3||geo.groups.length||
     geo.drawRange.start!==0||geo.drawRange.count!==Infinity)return null;
  if(!geo.boundingBox)geo.computeBoundingBox();
  const {min,max}=geo.boundingBox;
  const extent=Math.max(max.x-min.x,max.y-min.y,max.z-min.z);
  if(!(extent>0&&Number.isFinite(extent)))return null;
  // At most ~1/36 of the actor's span per cell. The light covers 280 m
  // with 512 texels. Finer triangles contribute little to its silhouette.
  const cells=36,scale=(cells-.001)/extent;
  const first=new Int32Array(cells**3).fill(-1);
  const remap=new Uint32Array(position.count);
  for(let i=0;i<position.count;i++){
    const x=Math.floor((position.getX(i)-min.x)*scale);
    const y=Math.floor((position.getY(i)-min.y)*scale);
    const z=Math.floor((position.getZ(i)-min.z)*scale);
    const key=x+cells*(y+cells*z);
    if(first[key]===-1)first[key]=i;
    remap[i]=first[key];
  }
  const original=index.array,short=new original.constructor(Math.ceil(original.length*.6));
  let count=0;
  for(let i=0;i<original.length;i+=3){
    const a=remap[original[i]],b=remap[original[i+1]],c=remap[original[i+2]];
    if(a===b||a===c||b===c)continue;
    if(count+3>short.length)return null;
    short[count++]=a;short[count++]=b;short[count++]=c;
  }
  if(!count)return null;
  const detail=kind?compactSkin(geo,extent,kind==='hero'?124:110):null;
  const packed=new original.constructor(original.length+count+(detail?.length??0));
  packed.set(original);packed.set(short.subarray(0,count),original.length);
  if(detail)packed.set(detail,original.length+count);
  geo.setIndex(new index.constructor(packed,1));
  geo.setDrawRange(0,original.length);
  return {start:original.length,count,detail:detail&&{full:original.length,start:original.length+count,count:detail.length}};
}

export function installShadowGeometry(mesh,kind=null){
  if(!mesh.isSkinnedMesh||installed.has(mesh)||Array.isArray(mesh.material)||
     mesh.material.alphaTest>0||mesh.customDepthMaterial)return;
  const geometry=mesh.geometry;
  if(!ranges.has(geometry))ranges.set(geometry,makeRange(geometry,kind));
  const range=ranges.get(geometry);
  if(!range)return;
  installed.add(mesh);
  if(range.detail)installCameraDetail(mesh,range.detail,kind);
  const before=mesh.onBeforeShadow,after=mesh.onAfterShadow;
  mesh.onBeforeShadow=function(renderer,object,camera,lightCamera,geo,material,group){
    before.call(this,renderer,object,camera,lightCamera,geo,material,group);
    if(geo===geometry)geo.setDrawRange(range.start,range.count);
  };
  mesh.onAfterShadow=function(renderer,object,camera,lightCamera,geo,material,group){
    if(geo===geometry)geo.setDrawRange(0,range.start);
    after.call(this,renderer,object,camera,lightCamera,geo,material,group);
  };
}
