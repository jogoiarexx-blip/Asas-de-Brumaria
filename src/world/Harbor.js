import {buildPortLife,updatePortLife} from './PortLife.js';
import * as THREE from 'three';
import {coastMesh} from './CoastMesh.js';
import {DOCKS,DECK_Y,PORT_YAW,portPoint,SEA_ROUTES,sailPose} from './HarborRoutes.js';

function cutter(color){
  const {piece,face,finish}=coastMesh();
  const oak=0x965332,keel=0x492c25,linen=0xffeac0;
  const ribs=[[-4,.87],[-2.6,1.45],[1.7,1.48],[3.5,.9],[4.7,.03]];
  for(let i=1;i<ribs.length;i++){
    const [a,w]=ribs[i-1],[b,r]=ribs[i];
    const y=i===4?1.45:1;
    face(oak,[-w,1,a],[w,1,a],[r,y,b],[-r,y,b]);
    for(const s of [-1,1]){
      face(keel,[s*w,1,a],[s*r,y,b],[s*r*.7,-.5,b],[s*w*.7,-.5,a]);
      face(color,[s*w*1.01,1,a],[s*r*1.01,y,b],[s*r*.97,y-.19,b],[s*w*.97,.81,a]);
    }
  }
  face(keel,[-.87,1,-4],[.87,1,-4],[.61,-.5,-4],[-.61,-.5,-4]);
  piece(keel,0,5,0,.21,8.5,.21,0,0,true);
  piece(oak,0,2,-1.8,.15,.15,4.1);
  piece(oak,0,1.36,-2.7,2,.65,1);
  // Curved mainsail with contrasting canvas panels and a jib.
  const edge=(j,t)=>[.78*Math.sin(t*Math.PI)*(1-j/6),2+j,(-3.8+3.48*j/6)*t-.12];
  for(let j=0;j<6;j++)for(let k=0;k<4;k++){
    const a=k/4,b=(k+1)/4;
    face(j===1||j===5?color:linen,edge(j,a),edge(j,b),edge(j+1,b),edge(j+1,a));
  }
  face(linen,[0,8,.22],[.42,2.1,3.96],[0,2.1,.22]);
  face(color,[0,9.25,0],[0,8.45,0],[.33,8.65,-2.1]);
  return finish('VELEIRO');
}

export function buildHarbor(world){
  const {piece,face,finish}=coastMesh();
  const beam=0x583425,oak=0xb77e49,trim=0xf8ce84;
  const fixed=(u,v,w,d,h,type,y=DECK_Y)=>{
    const p=portPoint(u,v);
    const o=world.addObstacle(p.x,y,p.z,Math.hypot(w,d)/2,h,type);
    Object.assign(o,{shape:'box',halfWidth:w/2,halfDepth:d/2,angle:PORT_YAW});
  };
  for(const [i,[u,v,w,d]] of DOCKS.entries()){
    if(i===1)continue; // keep the original pier, its moorings and lantern
    const n=Math.ceil(d/.85);
    for(let j=0;j<n;j++)piece([oak,0x99623e,0xad7045][j%3],u,DECK_Y-.13,v-d/2+(j+.5)*d/n,w,.26,d/n-.028);
    for(const sign of [-1,1]){
      piece(beam,u,0,v+sign*(d/2-.3),w,.64,.39);
      const length=Math.max(w,d),posts=Math.ceil(length/4);
      for(let j=0;j<=posts;j++){
        const t=j/posts-.5;
        const x=u+(w>d?t*(w-.6):sign*(w/2-.23));
        const z=v+(w>d?sign*(d/2-.23):t*(d-.6));
        piece(beam,x,-1.32,z,.46,3.9,.46,0,0,true);
      }
    }
  }
  // Gabled warehouses facing the open promenade.
  for(const [u,roof] of [[-22,0x257578],[6,0xa84433]]){
    const v=123;
    piece(oak,u,2.63,v,7.4,4,4.4);
    for(let j=-3;j<=3;j++)piece(beam,u+j*1.14,2.6,v+2.23,.1,4,.14);
    for(const s of [-1,1]){
      piece(roof,u,5.34,v+s*1.43,8.4,.35,3.5,s*.5);
      const edge=u+s*3.7;
      face(oak,[edge,4.6,v-2.25],[edge,4.6,v+2.25],[edge,6.13,v]);
      piece(beam,u+2.45*s,2.9,v+2.3,1.31,1.52,.13);
      piece(trim,u+2.45*s,2.9,v+2.4,1.04,1.2,.1);
      piece(beam,u+2.45*s,2.9,v+2.47,.1,1.2,.07);
    }
    piece(beam,u,2.1,v+2.32,2.24,2.96,.15);
    piece(trim,u,3.66,v+2.4,2.7,.14,.18);
    fixed(u,v,7.5,4.8,5.7,'boathouse');
  }
  piece(beam,-14,4.9,122,.58,9,.58);
  piece(oak,-16,9,122,6.3,.38,.55);
  piece(beam,-15.6,7.35,122,.28,4.4,.34,0,.8);
  piece(beam,-18.8,7,122,.07,4,.07);
  piece(0x45545b,-18.8,5.1,122,.6,.62,.4);
  fixed(-14,122,.65,.65,8.9,'crane');
  fixed(-16,122,6.4,.68,.85,'boom',8.6);
  for(const [u,v] of [[-6,122],[-24,128.5],[8,128]]){
    for(const [x,y] of [[-.78,1.4],[.78,1.4],[0,2.88]]){
      piece(0xd99b5b,u+x,y,v,1.46,1.46,1.46);
      for(const s of [-1,1])piece(beam,u+x+s*.54,y,v,.12,1.51,1.51);
    }
    fixed(u,v,3.1,1.55,3,'cargo');
  }
  for(const [u,v] of [[-29.8,144],[-7,141],[10,121],[-30,121]]){
    piece(beam,u,2.5,v,.24,4,.24);
    piece(beam,u,5,v,.86,.15,.86);
    const p=portPoint(u,v);
    const lamp=new THREE.Mesh(world.pierLamp.geometry,world.pierLamp.material);
    lamp.scale.setScalar(1.6);lamp.position.set(p.x,4.48,p.z);world.scene.add(lamp);world.villageLamps.push(lamp);
    fixed(u,v,.3,.3,4.5,'harbor-lantern');
  }
  for(let v=25;v<84;v+=1.4){
    const p=portPoint(0,v);
    const y=world.heightAt(p.x,p.z);
    const next=portPoint(0,v+1);
    piece(v%3<1.5?0xac9e87:0x958b7c,0,y-.1,v,2.7,.33,1.42,Math.atan(y-world.heightAt(next.x,next.z)));
  }
  const quay=finish('PORTO_DO_REFUGIO');quay.rotation.y=PORT_YAW;world.scene.add(quay);
  const wakeGeo=new THREE.BufferGeometry();
  const verts=[];
  for(const s of [-1,1])verts.push(s*.85,0,-2,s*1.42,0,-2.1,s*4.2,0,-13);
  wakeGeo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
  const wakeMat=new THREE.MeshBasicMaterial({color:0xd4fffa,side:THREE.DoubleSide,forceSinglePass:true,transparent:true,opacity:.58,depthWrite:false});
  const boats=SEA_ROUTES.map(route=>{
    const root=new THREE.Group(),hull=cutter(route.color),wake=new THREE.Mesh(wakeGeo,wakeMat);
    root.add(hull,wake);world.scene.add(root);
    const body=world.addObstacle(0,-1.5,0,4.95,2.05,'cutter');
    Object.assign(body,{moving:true,shape:'box',halfWidth:1.47,halfDepth:4.45});
    const mast=world.addObstacle(0,-.2,0,.4,8.7,'mast');mast.moving=true;
    return {root,hull,wake,body,mast,route,pose:{}};
  });
  const harbor={quay,boats,away:false,...buildPortLife(world)};
  updateHarbor(harbor,0);
  return harbor;
}

export function updateHarbor(harbor,time,eye){
  if(harbor.away){
    harbor.quay.visible=false;
    for(const boat of harbor.boats)boat.root.visible=false;
    for(const launch of harbor.launches)launch.root.visible=false;
    for(const angler of harbor.anglers)angler.root.visible=false;
    return;
  }
  updatePortLife(harbor,time,eye);
  harbor.quay.visible=!eye||Math.hypot(eye.x-57,eye.z-111)<440;
  for(const {root,hull,wake,body,mast,route,pose} of harbor.boats){
    const {x,y,z,yaw}=sailPose(route,time,pose);
    root.position.set(x,y,z);root.rotation.y=yaw;
    body.x=mast.x=x;body.z=mast.z=z;body.angle=yaw;
    const range=eye?Math.hypot(eye.x-x,eye.z-z):0;
    root.visible=range<440;
    if(!root.visible)continue;
    hull.rotation.z=.057*Math.sin(time*1.5+route.phase);
    hull.rotation.x=.032*Math.cos(time*1.9+route.phase);
    wake.visible=range<210;wake.position.y=-.71-y;
    wake.scale.z=.92+.13*Math.sin(time*2.3+route.phase);
  }
}
