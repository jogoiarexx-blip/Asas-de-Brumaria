import * as THREE from 'three';
import {coastMesh} from './CoastMesh.js';

// Build out to sea from the solid cliff. Keep the water and the tunnel empty
// below the cap and derive the roof/wall collisions from the same dimensions.
export function tideCave(world,root,g){
  const {piece,face,finish}=coastMesh(),x=g.offset;
  const slate=g.sign>0?0x44687b:0x986d54;
  const block=(u,y,v,w,h,d)=>{
    const o=world.addObstacle(g.x+g.sign*u,y,g.z+g.sign*v,Math.hypot(w,d)/2,h,'sea-cave');
    Object.assign(o,{shape:'box',halfWidth:w/2,halfDepth:d/2});
  };
  for(const side of [-1,1]){
    const u=x+side*9;
    block(side*9,-4,10,6,17,21);
    block(side*6,9.5,10,3,3.5,21);
    for(let j=0;j<5;j++){
      const d=2+j*4;
      const height=12.3+Math.cos(j*2+side)*.7;
      piece(j%2?slate:0x455360,u,4.3,d,5.8,17,4.7,0,side*.042,true);
      piece(0x394554,u,5,d,5.9,15,4.1);
      piece(slate,x+side*6.5,height-1,d,4,3.3,4.7,0,-side*.4);
      const base=x+side*5.88;
      const tip=[base-side*(.38+j%2*.33),4.4+j%3,d+.28];
      face(g.color,[base,1,d-.6],[base,1.8,d+.63],tip);
      face(0xf1e3ba,[base,1.8,d+.63],[base-side*.42,1.3,d],tip);
    }
  }
  piece(slate,x,14,10,24,4.3,21);
  piece(0x62855c,x,16.3,10,24.1,.42,21.2);
  block(0,11.85,10,24,4.7,21);
  root.add(finish('GRUTA_MARINHA'));
  const gem=new THREE.Mesh(new THREE.OctahedronGeometry(1.32),
    new THREE.MeshBasicMaterial({color:g.color}));
  gem.position.set(x,6.2,2.7);root.add(gem);
  return gem;
}
