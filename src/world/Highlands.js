import * as THREE from 'three';
import {RIDGES} from '../systems/AuroraRoute.js';
import {seededRandom} from '../utils/math.js';

// One vertex-coloured batch per ridge. Each tier has a matching collision
// cylinder, leaving the gaps between adjacent peaks navigable.
export function ridge(peaks,seed,ice=false){
  const random=seededRandom(seed),vertices=[],colors=[],obstacles=[],paint=new THREE.Color();
  const rock=ice?[0x273052,0x424873,0x625480,0x7587ab]:[0x314553,0x475e69,0x637777,0x869396];
  const turf=ice?0x329792:0x689444,cap=ice?0xc2f6fc:0xe6f1e7;
  function tri(a,b,c,ink,light=1){
    vertices.push(...a,...b,...c);
    paint.setHex(ink).multiplyScalar(light);
    for(let i=0;i<3;i++)colors.push(paint.r,paint.g,paint.b);
  }
  function loop(x,y,z,r,n,phase=0,rough=0){
    return Array.from({length:n},(_,i)=>{
      const a=phase+i*Math.PI*2/n,d=r*(1-rough*random());
      return [x+Math.cos(a)*d,y,z+Math.sin(a)*d];
    });
  }
  function band(a,b,ink){
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length,shade=.78+random()*.34;
      tri(a[i],b[i],a[j],ink,shade);
      tri(a[j],b[i],b[j],ink,shade*.93);
    }
  }
  function taper(x,y,z,r,h,top,ink,n=6){
    const base=loop(x,y,z,r,n),lip=loop(x,y+h,z,top,n);
    band(base,lip,ink);
    if(top)lip.forEach((p,i)=>tri([x,y+h,z],lip[(i+1)%n],p,ink));
  }
  for(const [x,z,r,h] of peaks){
    const phase=random()*6,lean=.16*r,profile=.74+random()*.72;
    const dx=Math.cos(phase)*lean,dz=Math.sin(phase)*lean;
    let low=loop(x,-4,z,r,12,phase,.09),bottom=-4,width=r,cx=x,cz=z;
    for(const [t,w,ink] of [[.08,.96,rock[0]],[.12,.82,turf],[.44,.74,rock[1]],[.48,.61,turf],[.72,.51,rock[2]],[.84,.37,rock[3]],[.87,.31,h>65?cap:turf],[1,.09,h>65?cap:rock[3]]]){
      const top=t*h,u=x+dx*t,v=z+dz*t;
      const next=r*(t<=.48?w:Math.pow(w,profile));
      const high=loop(u,top,v,next,12,phase,.14);
      if(t>.48)for(let j=0;j<12;j++)high[j][1]-=h*.052*(1+Math.cos(phase+3*j));
      band(low,high,ink);
      obstacles.push({x:cx,z:cz,bottom,top,radius:Math.max(width,next+Math.hypot(u-cx,v-cz)),type:'ridge'});
      low=high;bottom=top;width=next;cx=u;cz=v;
    }
    low.forEach((p,i)=>tri([cx,h,cz],low[(i+1)%12],p,cap));
    // Split crests and buttresses break up the repeating outline.
    for(let i=0;i<9;i++){
      const a=phase+i*2.4,span=r*(.13+random()*.11),k=.55+random()*.4;
      const u=x+dx*.5+Math.cos(a)*r*.44,v=z+dz*.5+Math.sin(a)*r*.44;
      taper(u,h*.27,v,span,h*(k-.27),span*.36,rock[i%3],5);
      taper(u,h*k,v,span*.36,h*.055,.1,h>65?cap:rock[3],5);
      obstacles.push({x:u,z:v,bottom:h*.27,top:h*(k+.055),radius:span,type:'buttress'});
    }
    // Fir silhouettes on the ledges, interspersed with quartz outcrops.
    for(let i=0;i<17;i++){
      const a=i*2.4+phase,t=i%3===0?.46:.10,d=r*(t>.4?.68:.88);
      const u=x+dx*t+Math.cos(a)*d,v=z+dz*t+Math.sin(a)*d,y=h*t-1.5,size=3+random()*5;
      if(ice&&i%2===0){
        taper(u,y,v,1.45,size*1.7,.12,i%4?0x91e7e1:0xc8afff,5);
      }else{
        taper(u,y,v,.34,size*.68,.24,0x524033,4);
        taper(u,y+size*.32,v,size*.35,size,.06,0x155257,5);
        taper(u,y+size*.7,v,size*.26,size*.79,.05,0x367966,5);
      }
    }
    for(let i=0;i<7;i++){
      const a=i*.89,d=r*(1+random()*.15);
      taper(x+Math.cos(a)*d,-3,z+Math.sin(a)*d,r*.14,3.5+random()*3,r*.07,rock[1]);
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  const mesh=new THREE.Mesh(geometry,new THREE.MeshLambertMaterial({vertexColors:true}));
  mesh.name=ice?'Basalto e quartzo':'Cordilheira das Brumas';
  return {mesh,obstacles};
}

// Water sheets share the village cascade texture, including its scrolling UVs.
// The cloned material belongs to this region and can be disposed independently.
export function ridgeFalls(world,streams){
  const xyz=[],uv=[],index=[],spray=[];
  for(const [x,z,r,h,a] of streams){
    const sin=Math.sin(a),cos=Math.cos(a);
    for(let j=0;j<50;j++){
      const u=Math.cos(2.4*j)*(2+j%7),v=r*1.11+2+Math.sin(2.4*j)*(1+j%4);
      spray.push(x+sin*v+cos*u,.25+Math.cos(j)*.54,z+cos*v-sin*u);
    }
    for(const [offset,width] of [[0,3.6],[5.5,1.2],[-4.7,.65]]){
      let distance=0,lastY=h*.73;
      for(let j=0;j<=18;j++){
        const t=j/18,y=h*.73-(h*.73+1.4)*t*t;
        const radius=r*(.39+Math.sqrt(t)*.72)+t*2;
        distance+=lastY-y;lastY=y;
        const i=xyz.length/3;
        for(const side of [-1,1]){
          const d=offset+side*width*(1+.25*t);
          xyz.push(x+sin*radius+cos*d,y,z+cos*radius-sin*d);
          uv.push((side+1)/2,distance/10);
        }
        if(j)index.push(i-2,i-1,i,i,i-1,i+1);
      }
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(index);
  const mesh=new THREE.Mesh(geo,world.cascades.material.clone());
  mesh.name='Véus de água';mesh.renderOrder=2;
  const mist=new THREE.BufferGeometry();
  mist.setAttribute('position',new THREE.Float32BufferAttribute(spray,3));
  const foam=new THREE.Points(mist,new THREE.PointsMaterial({size:3,color:0xb5faff,
    map:world.lanternGlow.material.map,transparent:true,opacity:.85,depthWrite:false,blending:THREE.AdditiveBlending}));
  foam.renderOrder=3;mesh.add(foam);
  return mesh;
}

export function arch(x,y,z,ink){
  const gate=new THREE.Group(),stone=new THREE.MeshLambertMaterial({color:0x37435f});
  gate.position.set(x,y,z);
  const rim=new THREE.Mesh(new THREE.TorusGeometry(16,2,6,32),stone);
  const halo=new THREE.Mesh(new THREE.TorusGeometry(14,.64,6,48),new THREE.MeshBasicMaterial({color:ink}));
  gate.add(rim,halo);
  const gems=new THREE.InstancedMesh(new THREE.OctahedronGeometry(1),halo.material,12);
  const dummy=new THREE.Object3D();
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    dummy.position.set(Math.sin(a)*16,Math.cos(a)*16,0);dummy.rotation.z=-a;
    dummy.scale.set(1.18,i%3===0?5:3,2.7);dummy.updateMatrix();gems.setMatrixAt(i,dummy.matrix);
  }
  gate.add(gems);
  return gate;
}

export function buildHighlands(world,parent,portal){
  for(const [i,chain] of RIDGES.entries()){
    const {mesh,obstacles}=ridge(chain,812+i);
    world.obstacles.push(...obstacles);
    world.finishRock(mesh.material);
    parent.add(mesh,ridgeFalls(world,[[...chain[0],i?Math.PI:.43],[...chain[3],i?-1.8:-.52]]));
  }
  const ring=arch(portal.x,portal.y,portal.z,0xef9bff);
  ring.name='Portal da Aurora';
  parent.add(ring);
}
