import * as THREE from 'three';
import {refugeCoast} from './refugeCoast.js';

// One vertex-coloured mesh for the shore, trees and tower. The lantern
// shares the pier's emissive material and the village's night cycle.
export function buildRefugeCoast(world){
  const positions=[],colors=[],tint=new THREE.Color();
  const tau=2*Math.PI;
  function face(a,b,c,color,light=1){
    positions.push(...a,...b,...c);
    tint.setHex(color).multiplyScalar(light);
    for(let i=0;i<3;i++)colors.push(tint.r,tint.g,tint.b);
  }
  function band(low,high,color){
    for(let i=0;i<low.length;i++){
      const j=(i+1)%low.length;
      const shade=.94+.06*Math.sin(i*17+low[i][0]);
      face(low[i],high[i],low[j],color,shade);
      face(low[j],high[i],high[j],color,shade);
    }
  }
  function disk(ring,center,color,underside=false){
    ring.forEach((v,i)=>{
      const next=ring[(i+1)%ring.length];
      if(underside)face(center,v,next,color);
      else face(center,next,v,color);
    });
  }
  function circle(x,z,y,r,n){
    return Array.from({length:n},(_,i)=>[x+r*Math.cos(i*tau/n),y,z+r*Math.sin(i*tau/n)]);
  }
  function taper(x,z,b,t,r,R,color,n=8){
    const low=circle(x,z,b,r,n),high=circle(x,z,t,R,n);
    band(low,high,color);
    disk(high,[x,t,z],color);
    disk(low,[x,b,z],color,true);
  }
  function beacon(x,z){
    taper(x,z,5,15.6,3.25,2.1,0xc2b393);
    taper(x,z,9,10.6,2.9,2.72,0xb64d36);
    taper(x,z,14.9,15.9,2.35,3.3,0x563f34);
    for(const [u,,v] of circle(x,z,0,2,6))taper(u,v,15.8,19,.21,.17,0x4d3931,5);
    taper(x,z,18.8,19.3,3.3,3.15,0xd28a45);
    taper(x,z,19.3,22,3.15,.18,0x236263);
    const lamp=new THREE.Mesh(new THREE.OctahedronGeometry(1.45),world.pierLamp.material);
    lamp.name='LUZ_DO_PORTO';
    lamp.position.set(x,17.4,z);
    world.scene.add(lamp);
    world.villageLamps.push(lamp);
  }
  for(const [index,p] of refugeCoast().entries()){
    const {x,z,radius:r,bottom,top,kind,grass}=p;
    world.addObstacle(x,bottom,z,r,top-bottom,'coast-'+kind);
    if(kind==='beacon'){beacon(x,z);continue;}
    const height=top-bottom,phase=index*2.4;
    // Vertical ridges persist between ledges. The silhouette stays
    // inside the same radius used by swept camera and flight collisions.
    function layer(t,width){
      return Array.from({length:11},(_,i)=>{
        const angle=i*tau/11+phase;
        const size=r*width*(.945+.055*Math.cos(i*7+phase+t*2));
        const y=bottom+height*(t+.035*Math.sin(3*angle)*Math.sin(Math.PI*t));
        return [x+size*Math.cos(angle),y,z+size*Math.sin(angle)];
      });
    }
    let low=layer(0,.97);
    disk(low,[x,bottom,z],0x485258,true);
    for(const [t,w,color] of [[.17,1,0x566567],[.52,.95,0x707a79],[.59,.985,0x59676a],
      [.91,.94,0x87908b],[1,.87,grass?0x658342:0x80847a]]){
      const high=layer(t,w);
      band(low,high,color);
      low=high;
    }
    disk(low,[x,top,z],grass?0x91a74d:0x88908a);
    if(!grass||r<7)continue;
    for(let i=0;i<4;i++){
      const angle=phase+i*2.2,h=2.5+1.8*(1+Math.sin(angle*3));
      const u=x+.5*r*Math.cos(angle),v=z+.5*r*Math.sin(angle);
      taper(u,v,top,top+h*.72,h*.27,.04,0x214f40,6);
      taper(u,v,top+h*.33,top+h,h*.21,.04,0x407440,6);
      world.addObstacle(u,top,v,h*.21,h,'coast-pine');
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  const shore=new THREE.Mesh(geometry,new THREE.MeshLambertMaterial({vertexColors:true}));
  shore.name='PENHASCOS_DO_REFUGIO';
  shore.receiveShadow=true;
  world.scene.add(shore);
  return shore;
}
