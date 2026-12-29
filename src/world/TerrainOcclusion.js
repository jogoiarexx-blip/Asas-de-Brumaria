// Conservative lower envelope of the *rendered* solid mountain, never the
// cave colliders. Every triangle touching a cell contributes its lowest Y.
// Cells at the open edge of the disk are deliberately excluded.
export class TerrainOcclusion {
  constructor(geometry,cx,cz,radius){
    const step=this.step=6,n=this.n=Math.ceil(2*radius/step);
    this.x=cx-radius;this.z=cz-radius;
    const floor=this.floor=new Float32Array(n*n).fill(Infinity);
    const p=geometry.attributes.position,ix=geometry.index.array;
    for(let i=0;i<ix.length;i+=3){
      const a=ix[i],b=ix[i+1],c=ix[i+2];
      const x0=Math.max(0,Math.floor((Math.min(p.getX(a),p.getX(b),p.getX(c))-this.x)/step));
      const x1=Math.min(n-1,Math.floor((Math.max(p.getX(a),p.getX(b),p.getX(c))-this.x)/step));
      const z0=Math.max(0,Math.floor((Math.min(p.getZ(a),p.getZ(b),p.getZ(c))-this.z)/step));
      const z1=Math.min(n-1,Math.floor((Math.max(p.getZ(a),p.getZ(b),p.getZ(c))-this.z)/step));
      const low=Math.min(p.getY(a),p.getY(b),p.getY(c));
      for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++)floor[z*n+x]=Math.min(floor[z*n+x],low);
    }
    for(let z=0;z<n;z++)for(let x=0;x<n;x++){
      const k=z*n+x;
      const edge=Math.hypot(Math.abs((x+.5)*step-radius)+step/2,Math.abs((z+.5)*step-radius)+step/2);
      if(edge>=radius-step||!Number.isFinite(floor[k]))floor[k]=-Infinity;
    }
  }

  // Project the entire box through successive vertical cuts. Only reject
  // when a contiguous strip covers every ray, including the top corners.
  hides(eye,box){
    const {min,max}=box,{step,n,floor}=this;
    const alongX=Math.abs(min.x+max.x-2*eye.x)>=Math.abs(min.z+max.z-2*eye.z);
    const a=alongX?'x':'z',b=alongX?'z':'x';
    const d0=min[a]-eye[a],d1=max[a]-eye[a];
    if(!(d0>24||d1< -24)||eye.y<=0)return false;
    const left=min[b]-eye[b],right=max[b]-eye[b],dy=max.y-eye.y;
    const from=Math.max(0,Math.floor((Math.min(eye[a],max[a])-this[a])/step));
    const to=Math.min(n-1,Math.floor((Math.max(eye[a],min[a])-this[a])/step));
    for(let i=from;i<=to;i++){
      const d=this[a]+(i+.5)*step-eye[a];
      const t0=d/d0,t1=d/d1;
      if(Math.min(t0,t1)<=0||Math.max(t0,t1)>=1)continue;
      const height=eye.y+Math.max(t0*dy,t1*dy)+1.5;
      const lo=Math.floor((eye[b]+Math.min(t0*left,t1*left)-this[b]-.5)/step);
      const hi=Math.floor((eye[b]+Math.max(t0*right,t1*right)-this[b]+.5)/step);
      if(lo<0||hi>=n)continue;
      let j=lo;
      while(j<=hi&&floor[alongX?j*n+i:i*n+j]>height)j++;
      if(j>hi)return true;
    }
    return false;
  }
}
