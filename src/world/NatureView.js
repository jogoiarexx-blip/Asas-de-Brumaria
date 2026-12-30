// These instanced batches use world-space poses, no shadows and one main camera.
// Keep simulation arrays intact, even if the photo camera turns between ticks.
export class NatureView {
  constructor(THREE){
    this.cache=new WeakMap();
    this.sphere=new THREE.Sphere();
    this.active=[];this.revision=null;
    this.total=this.drawn=this.reused=0;
  }
  begin(world,frustum,revision=null){
    this.end();
    this.total=this.drawn=this.reused=0;
    this.revision=revision;
    this.select(world.cloudMesh,frustum,0);
    this.select(world.birdMesh,frustum,1.05); // maximum wing displacement
    this.select(world.pollenMesh,frustum,0);
    for(const grass of world.grassByIsland.values())this.select(grass,frustum,1.1);
    for(const flowers of world.flowersByIsland.values())this.select(flowers,frustum,0);
  }
  select(mesh,frustum,padding){
    if(!mesh?.visible||!mesh.count)return;
    const m=mesh.instanceMatrix,c=mesh.instanceColor;
    let state=this.cache.get(mesh);
    if(!state){
      const geo=mesh.geometry;
      if(!geo.boundingSphere)geo.computeBoundingSphere();
      const bound=geo.boundingSphere;
      state={mesh,radius:bound.center.length()+bound.radius+padding,
        matrices:new Float32Array(m.array.length),colors:c?new Float32Array(c.array.length):null,
        outside:new Uint8Array(m.count),indices:new Uint32Array(m.count),radii:new Float32Array(m.count),version:-1};
      this.cache.set(mesh,state);
    }
    const a=m.array,b=c?.array;
    const refresh=state.version!==m.version||state.colorVersion!==c?.version;
    // A skipped (hidden) island may return several camera changes later.
    // Compare its own revision, not just whether the camera moved this frame.
    const reuse=!refresh&&this.revision!==null&&state.revision===this.revision&&state.count===mesh.count;
    if(reuse)this.reused+=mesh.count;
    const used=reuse?state.used:this.pack(mesh,state,frustum,refresh);
    state.revision=this.revision;
    state.count=mesh.count;state.used=used;state.culled=mesh.frustumCulled;
    this.total+=mesh.count;this.drawn+=used;
    state.source=a;state.tint=b;
    m.array=state.matrices;
    if(c)c.array=state.colors;
    mesh.count=used;mesh.frustumCulled=false;
    if(!used)mesh.visible=false;
    state.version=m.version;state.colorVersion=c?.version;
    this.active.push(state);
  }
  pack(mesh,state,frustum,refresh){
    const m=mesh.instanceMatrix,c=mesh.instanceColor;
    const a=m.array,b=c?.array,s=this.sphere;
    let used=0,changed=refresh;
    for(let i=0;i<mesh.count;i++){
      const k=i*16;
      if(refresh||i>=state.count){
        // Orthogonal basis, possibly non-uniform scale. Include wind and wing motion.
        const x=a[k]**2+a[k+1]**2+a[k+2]**2;
        const y=a[k+4]**2+a[k+5]**2+a[k+6]**2;
        const z=a[k+8]**2+a[k+9]**2+a[k+10]**2;
        state.radii[i]=state.radius*Math.sqrt(Math.max(x,y,z));
      }
      s.center.fromArray(a,k+12);s.radius=state.radii[i];
      // Test the previous rejecting plane first. All six current planes
      // must still pass before accepting an instance after a turn.
      const planes=frustum.planes,first=state.outside[i];
      if(planes[first].distanceToPoint(s.center)<-s.radius)continue;
      let rejected=false;
      for(let j=0;j<6;j++){
        if(j===first)continue;
        if(planes[j].distanceToPoint(s.center)<-s.radius){
          state.outside[i]=j;rejected=true;break;
        }
      }
      if(rejected)continue;
      if(refresh||state.indices[used]!==i||used>=state.used){
        state.indices[used]=i;
        for(let j=0;j<16;j++)state.matrices[16*used+j]=a[k+j];
        if(b)for(let j=0;j<3;j++)state.colors[3*used+j]=b[3*i+j];
        changed=true;
      }
      used++;
    }
    if(changed&&used){
      upload(m,used);
      if(c)upload(c,used);
    }
    return used;
  }
  end(){
    for(const state of this.active){
      const mesh=state.mesh;
      mesh.instanceMatrix.array=state.source;
      if(state.tint)mesh.instanceColor.array=state.tint;
      mesh.count=state.count;mesh.frustumCulled=state.culled;mesh.visible=true;
    }
    this.active.length=0;
  }
}
function upload(attribute,count){
  attribute.clearUpdateRanges();
  attribute.addUpdateRange(0,count*attribute.itemSize);
  attribute.needsUpdate=true;
}
