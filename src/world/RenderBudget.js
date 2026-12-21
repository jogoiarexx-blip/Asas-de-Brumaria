// Only choose how much of a prebuilt mesh to draw. Flight, collisions,
// navigation and the 512/1024/2048 px texture queue are independent.
const DISTANCES={
  economy:[95,260],balanced:[155,390],quality:[295,640]
};
export function islandDetail(distance,tier,previous=0){
  const [near,far]=DISTANCES[tier]??DISTANCES.balanced;
  if(!Number.isFinite(distance))return 0;
  if(distance<near+(previous===0?18:-18))return 0;
  if(distance<far+(previous===2?-32:32))return 1;
  return 2;
}

// The dense mesh already contains every vertex we need. Preserve the original
// normals, UVs, winding and last ring. Upload one index buffer per geometry.
export function islandRanges(indices,segments,rings){
  const ranges=[{start:0,count:indices.length}];
  for(const [angular,radial] of [[2,1],[3,3]]){
    const start=indices.length,stride=segments+1;
    for(let ring=0;ring<rings;ring+=radial){
      for(let j=0;j<segments;j+=angular){
        const a=ring*stride+j,b=Math.min(rings,ring+radial)*stride+j;
        const step=Math.min(angular,segments-j);
        indices.push(a,a+step,b,a+step,b+step,b);
      }
    }
    ranges.push({start,count:indices.length-start});
  }
  return ranges;
}

export class ShadowCadence {
  constructor(){this.reset();}
  reset(){this.age=Infinity;this.x=this.y=this.z=0;}
  refresh(focus,dt,tier,active,paused){
    if(!active){this.reset();return false;}
    if(!paused)this.age+=dt;
    const dx=focus.x-this.x,dy=focus.y-this.y,dz=focus.z-this.z;
    // Always refresh after a jump. Slow frames and detailed mode retain
    // one update per moving frame. Paused scenes can reuse the map.
    const moved=dx*dx+dy*dy+dz*dz>1.5*1.5;
    if(this.age!==Infinity&&!moved&&(paused||(tier==='balanced'&&this.age+1e-6<1/30)))return false;
    this.age=0;this.x=focus.x;this.y=focus.y;this.z=focus.z;
    return true;
  }
}
