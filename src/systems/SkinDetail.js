// Collapse only connected edges inside the same small spatial cell. Keep
// every open boundary (including split UV seams) and reuse the original
// indexed positions, skin weights, normals, UVs, skeleton and material.
export function compactSkin(geo,extent,cells){
  const source=geo.index.array,p=geo.attributes.position,min=geo.boundingBox.min;
  if(!geo.attributes.skinIndex||!geo.attributes.skinWeight||source.length<90000||
     source.length>1800000||p.count>500000||geo.morphAttributes.position?.length)return null;
  const boundary=new Int32Array(p.count),keys=new Int32Array(p.count),parent=new Uint32Array(p.count);
  const k=(cells-.001)/extent;
  for(let i=0;i<p.count;i++){
    keys[i]=Math.floor((p.getX(i)-min.x)*k)+cells*(Math.floor((p.getY(i)-min.y)*k)+
      cells*Math.floor((p.getZ(i)-min.z)*k));
    parent[i]=i;
  }
  // Interior fans contribute each neighbor twice.
  for(let i=0;i<source.length;i+=3){
    const a=source[i],b=source[i+1],c=source[i+2];
    boundary[a]^=b^c;boundary[b]^=a^c;boundary[c]^=a^b;
  }
  const root=i=>{
    while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}
    return i;
  };
  function link(a,b){
    if(keys[a]!==keys[b]||boundary[a]||boundary[b])return;
    const u=root(a),v=root(b);
    if(u!==v)parent[Math.max(u,v)]=Math.min(u,v);
  }
  for(let i=0;i<source.length;i+=3){
    const a=source[i],b=source[i+1],c=source[i+2];
    link(a,b);link(a,c);link(b,c);
  }
  for(let i=0;i<p.count;i++)parent[i]=root(i);
  const result=new source.constructor(Math.floor(source.length*.85));
  let n=0;
  for(let i=0;i<source.length;i+=3){
    const a=parent[source[i]],b=parent[source[i+1]],c=parent[source[i+2]];
    if(a===b||b===c||c===a)continue;
    if(n+3>result.length)return null;
    result[n++]=a;result[n++]=b;result[n++]=c;
  }
  return n?result.subarray(0,n):null;
}

export function installCameraDetail(mesh,range,kind){
  const geo=mesh.geometry;
  if(!geo.boundingSphere)geo.computeBoundingSphere();
  const sphere=geo.boundingSphere.clone();
  const before=mesh.onBeforeRender,after=mesh.onAfterRender;
  let reduced=false;
  mesh.onBeforeRender=function(renderer,scene,camera,geometry,material,group){
    before.call(this,renderer,scene,camera,geometry,material,group);
    if(geometry!==geo||!camera.isPerspectiveCamera)return;
    sphere.copy(this.boundingSphere??geo.boundingSphere).applyMatrix4(this.matrixWorld);
    const eye=camera.matrixWorld.elements,center=sphere.center;
    const distance=Math.hypot(center.x-eye[12],center.y-eye[13],center.z-eye[14]);
    const size=sphere.radius*camera.projectionMatrix.elements[5]/Math.max(.01,distance);
    // Hysteresis keeps wingbeats and bobbing from flipping the index range.
    const threshold=kind==='hero'?.24:.42;
    reduced=size<threshold*(reduced?1.1:.9);
    if(reduced){
      geometry.setDrawRange(range.start,range.count);
      const stats=camera.userData.flightBudget;
      if(stats)stats.saved+=(range.full-range.count)/3;
    }
  };
  mesh.onAfterRender=function(renderer,scene,camera,geometry,material,group){
    if(geometry===geo)geometry.setDrawRange(0,range.full);
    after.call(this,renderer,scene,camera,geometry,material,group);
  };
}
