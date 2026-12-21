import {GROTTOES} from '../systems/CoastalTravel.js';
import {tideCave} from './TideCaves.js';
import * as THREE from 'three';
import {coastMesh} from './CoastMesh.js';

// The headlands face Refúgio. Local +Z points out to sea.
export function buildSeaFalls(world,island){
  const {piece,face,finish}=coastMesh(),sign=island.falls;
  const cave=GROTTOES.find(g=>g.island===island.name);
  const origin=island.z+sign*island.r;
  const positions=[],uvs=[],indices=[],foam=[];
  const heights=sign>0?[16,31,23,36,19]:[12,18,26,16,11];
  const colors=sign>0?[0x305865,0x507987,0x819d99]:[0x8a685c,0xb58569,0xd2aa7c];
  const streams=sign>0?[1,3]:[2];
  for(let i=0;i<heights.length;i++){
    const x=(i-2)*7,h=heights[i],lip=streams.includes(i)?0:-1.7;
    const depth=19+(i%2)*4;
    const rings=[[-4,4.6,1],[h*(.29+.05*(i%3)),4.3,.5],[h*(.71+.06*Math.sin(i)),3.8,0],[h,3.6,0]];
    let prev;
    for(const [j,[y,w,offset]] of rings.entries()){
      const end=lip+offset,ridge=j===3?0:1.35*Math.cos(i*3+j*1.7);
      const rim=[[x-w,y,-depth],[x+w,y,-depth],[x+w,y,end-2],[x+w*.73,y+ridge,end],
        [x-w*.73,y-ridge,end],[x-w,y,end-2]];
      if(prev)for(let k=0;k<rim.length;k++){
        const n=(k+1)%rim.length;
        face(colors[j-1],prev[k],prev[n],rim[n],rim[k]);
      }
      prev=rim;
    }
    piece(sign>0?0x568263:0x9ba652,x,h,-depth/2+lip/2,7.3,.48,depth+lip);
    const block=world.addObstacle(island.x+sign*x,-4,origin+sign*(lip-depth)/2,
      Math.hypot(4.3,(depth+lip)/2+.5),h+4.24,'waterfall-cliff');
    Object.assign(block,{shape:'box',halfWidth:4.3,halfDepth:(depth+lip)/2+.5});
    if(!streams.includes(i)){
      for(let k=0;k<3;k++){
        const u=x+(k-1)*1.84,base=h+.2,size=.72+.25*Math.cos(i+k);
        piece(0x543f35,u,base+size,-5-k*3,.3,2*size,.3);
        for(let j=0;j<3;j++){
          const r=size*(2.7-j*.64);
          piece(j===2?0x458164:0x266455,u,base+size*(2+j),-5-k*3,r,size*1.65,r,0,0,true);
        }
        piece(colors[k],u,h*(.24+k*.22),lip,1.92,.97,1.16,0,.12*Math.sin(k+i));
      }
      continue;
    }
    // The main cascade lands on the cave roof, crosses its lip, then
    // falls a second time. The other northern stream stays unobstructed.
    const ledge=x===cave.offset;
    const start=positions.length/3;
    let distance=0,py=h+.42,pz=-12;
    for(let j=0;j<=22;j++){
      const t=Math.max(0,j-2)/20;
      let z=j<2?-12+j*6:t*7.5;
      let y=h+.42-(h+1.6)*t*t;
      if(ledge&&j>2){
        const a=Math.min(1,(j-2)/8),b=Math.max(0,(j-12)/10);
        z=4*a+16.7*Math.max(0,Math.min(1,(j-10)/2))+4*b;
        y=16.7+(h+.42-16.7)*(1-a*a)-17.9*b*b;
      }
      const w=2.16+.36*t+.68*t**6;
      distance+=Math.hypot(y-py,z-pz);py=y;pz=z;
      for(let k=0;k<=4;k++){
        positions.push(x+(k/2-1)*w,y,z+.22*Math.sin(k*2.7)*t);
        uvs.push(k/4,distance/9);
        if(j&&k){
          const a=start+j*5+k;
          indices.push(a-6,a-5,a,a-6,a,a-1);
        }
      }
    }
    for(let k=0;k<30;k++){
      const a=k*2.4,r=.8+(k%7)*.53;
      foam.push(x+Math.cos(a)*r,Math.sin(a)*.2+.15,(ledge?24.7:7.5)+Math.sin(a)*r*.75);
    }
  }
  const root=new THREE.Group();root.name='QUEDAS_'+island.name;
  root.position.set(island.x,0,origin);root.rotation.y=sign<0?Math.PI:0;
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geo.setIndex(indices);
  const veil=new THREE.Mesh(geo,world.cascades.material.clone());veil.renderOrder=2;
  const mistGeo=new THREE.BufferGeometry();
  mistGeo.setAttribute('position',new THREE.Float32BufferAttribute(foam,3));
  const spray=new THREE.Points(mistGeo,new THREE.PointsMaterial({
    size:2.6,color:0xc7faff,map:world.lanternGlow.material.map,
    transparent:true,opacity:.83,depthWrite:false,blending:THREE.AdditiveBlending
  }));
  spray.renderOrder=3;
  const cliff=finish('FALÉSIA');
  world.finishRock(cliff.material);
  root.add(cliff,veil,spray);world.scene.add(root);
  const gem=tideCave(world,root,cave);
  return {root,veil,spray,gem,cave,streams:streams.length};
}
export function updateSeaFalls(falls,time,eye){
  for(const {root,spray,gem,cave,veil} of falls){
    const distance=eye?Math.hypot(eye.x-root.position.x,eye.z-root.position.z):Infinity;
    root.visible=distance<680;
    spray.visible=distance<230;
    if(root.visible)gem.rotation.y=time*1.35;
    const near=eye&&Math.abs(eye.x-cave.x)<10&&Math.abs(eye.z-cave.z)<34&&eye.y<14;
    veil.material.opacity=near?.36:.92;
    if(spray.visible){
      spray.position.y=.2*Math.sin(time*4.4);
      spray.material.size=2.8+.52*Math.sin(time*3.7);
    }
  }
}
