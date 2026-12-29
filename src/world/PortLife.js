import * as THREE from 'three';
import {coastMesh} from './CoastMesh.js';
import {portPoint,PORT_YAW} from './HarborRoutes.js';
import {LAUNCHES,launchPose} from '../systems/CoastalTravel.js';

function launch(world,spec){
  const {piece,face,finish}=coastMesh();
  const ribs=[[-2.35,.94],[-1,1.18],[1,1.1],[2.1,.58],[2.61,.05]];
  for(let i=1;i<ribs.length;i++){
    const [a,w]=ribs[i-1],[b,r]=ribs[i];
    face(0xaf703f,[-w,.91,a],[w,.91,a],[r,.91,b],[-r,.91,b]);
    for(const s of [-1,1]){
      face(spec.color,[s*w,1.14,a],[s*r,1.14,b],[s*r*.62,-.46,b],[s*w*.62,-.46,a]);
      face(0xffde96,[s*w,1.17,a],[s*r,1.17,b],[s*r*.98,1.03,b],[s*w*.98,1.03,a]);
    }
  }
  piece(spec.color,0,.44,-2.35,1.91,1.4,.13);
  for(let j=0;j<7;j++)piece(0x5b382b,0,.92,j*.52-1.85,1.85,.028,.034);
  piece(0x663f2b,0,1.12,-1.7,1.95,.35,.44);
  piece(0x653721,0,1.36,.55,1.1,.86,.57);
  piece(0xe4b56a,0,1.79,.55,1.24,.14,.64);
  piece(0x29475a,0,1.9,-1.99,.075,2.21,.075);
  face(spec.color,[0,3,-2],[0,2.37,-2],[.18,2.65,-3.35]);
  const hull=finish(spec.name),root=new THREE.Group();
  const wake=new THREE.BufferGeometry();
  const v=[];
  for(const side of [-1,1])v.push(side*.75,0,-1.5,side*1.27,0,-2,side*3.2,0,-10);
  wake.setAttribute('position',new THREE.Float32BufferAttribute(v,3));
  const trail=new THREE.Mesh(wake,new THREE.MeshBasicMaterial({color:0xe4ffff,transparent:true,
    opacity:.7,depthWrite:false,side:THREE.DoubleSide}));
  trail.position.y=1.11;trail.visible=false;root.add(hull,trail);world.scene.add(root);
  const {x,z}=spec.moor;
  const collider=world.addObstacle(x,-1.4,z,2.48,2,'launch');collider.moving=true;
  const boat={root,hull,trail,collider,spec,pose:launchPose(spec)};
  positionLaunch(boat,0);
  return boat;
}
export function positionLaunch(boat,t){
  const {pose:p,collider,root,hull,trail}=boat;
  collider.x=p.x;collider.z=p.z;
  root.position.set(p.x,-.9,p.z);root.rotation.y=p.yaw;
  hull.position.y=Math.sin(t*1.9+p.x*.03)*.074;
  hull.rotation.z=.038*Math.cos(t*1.42+p.z*.1);
  hull.rotation.x=-.002*p.speed;
  trail.visible=p.speed>1.6;
  trail.scale.z=Math.max(.3,p.speed/22);
}

function angler(world,u,v,side,coat,phase){
  const {piece,finish}=coastMesh(),p=portPoint(u,v);
  const root=new THREE.Group();root.position.set(p.x,.65,p.z);
  root.rotation.y=PORT_YAW+side*Math.PI/2;
  for(const x of [-.15,.15]){
    piece(0x27374a,x,.43,0,.21,.75,.24);
    piece(0x453127,x,.105,.06,.24,.21,.37);
  }
  piece(coat,0,1.01,0,.64,.76,.43);
  piece(0xffcb74,0,1.29,.03,.68,.14,.47);
  piece(0xc68155,0,1.59,0,.43,.45,.42,0,0,true);
  piece(0x57362d,0,1.55,-.12,.46,.4,.26);
  piece(0xc79854,0,1.8,0,.84,.07,.84,0,0,true);
  piece(0xa5783b,0,1.91,0,.54,.21,.54,0,0,true);
  for(const x of [-.1,.1])piece(0x36271d,x,1.62,.21,.046,.06,.044);
  piece(0x67452f,.78,.26,-.27,.59,.52,.59,0,0,true);
  piece(0x7ebbc2,.78,.53,-.27,.5,.04,.5,0,0,true);
  root.add(finish('PESCADOR'));
  const tackle=coastMesh();
  for(const s of [-1,1]){
    tackle.piece(coat,s*.28,0,.28,.19,.21,.65);
    tackle.piece(0xd5996c,s*.2,0,.63,.19,.17,.2);
  }
  tackle.piece(0x6e4220,0,0,2.19,.048,.048,3.96);
  tackle.piece(0xffdc8a,0,0,4.16,.092,.092,.13);
  const rod=tackle.finish('VARA');rod.position.y=1.19;root.add(rod);
  const line=new THREE.Mesh(new THREE.BoxGeometry(.018,1,.018),new THREE.MeshBasicMaterial({color:0xcbe6d6}));
  const float=new THREE.Mesh(new THREE.OctahedronGeometry(.135),new THREE.MeshBasicMaterial({color:0xff643b}));
  root.add(line,float);world.scene.add(root);
  world.addObstacle(p.x,.65,p.z,.42,1.98,'angler');
  return {root,rod,line,float,phase};
}
export function buildPortLife(world){
  return {launches:LAUNCHES.map(spec=>launch(world,spec)),
    anglers:[angler(world,-29.6,134,-1,0x1d737c,0),angler(world,-7.5,133,1,0x994334,4.3)]};
}
export function updatePortLife(life,t,eye){
  for(const boat of life.launches){
    boat.root.visible=!eye||Math.hypot(eye.x-boat.pose.x,eye.z-boat.pose.z)<320;
    if(boat.root.visible)positionLaunch(boat,t);
  }
  for(const {root,rod,line,float,phase} of life.anglers){
    root.visible=!eye||Math.hypot(root.position.x-eye.x,root.position.z-eye.z)<175;
    if(!root.visible)continue;
    const a=t+phase,pull=Math.pow(Math.max(0,Math.sin(a*.64)),8);
    const angle=.11+.038*Math.sin(a*2)+.94*pull;
    rod.rotation.x=-angle;
    const tip=1.19+4.16*Math.sin(angle),z=4.16*Math.cos(angle);
    const water=-1.49+.085*Math.sin(a*3)+2.21*pull;
    line.position.set(0,(tip+water)/2,z);line.scale.y=tip-water;
    float.position.set(0,water,z);
  }
}
