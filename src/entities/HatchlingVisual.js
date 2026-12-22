import * as THREE from 'three';
import {batchRigidMeshes} from '../utils/rigBatch.js';
import {hatchlingPose} from './CreatureMotion.js';

// Three rescue hatchlings share their geometry. Only palette and transforms differ.
const bodyGeo=new THREE.SphereGeometry(1,14,10);
const eyeGeo=new THREE.SphereGeometry(1,12,10);
const pawGeo=new THREE.SphereGeometry(1,9,7);
const spotGeo=new THREE.SphereGeometry(1,6,4);
const hornGeo=new THREE.ConeGeometry(1,1,5);
const wingGeo=(()=>{
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute([
    0,0,0,  .85,.09,-.48,  2.15,.03,-.64,
    1.69,.04,-.17,  1.94,-.04,.19,  1.42,.04,.44,
    1.54,-.07,.88,  .91,.03,.63,  .62,-.03,.76
  ],3));
  g.setIndex([0,1,8,1,2,3,1,3,4,1,4,5,1,5,6,1,6,7,1,7,8]);
  g.computeVertexNormals();
  return g;
})();
const pupilMat=new THREE.MeshBasicMaterial({color:0x15394b});
const whiteMat=new THREE.MeshStandardMaterial({color:0xf4ffff,roughness:.26});
const sparkleMat=new THREE.MeshBasicMaterial({color:0xffffff});
const ringGeo=new THREE.TorusGeometry(4,.16,5,28);
const beamGeo=new THREE.CylinderGeometry(.12,.8,15,7,1,true);
const beamMat=new THREE.MeshBasicMaterial({color:0x83ffc7,transparent:true,opacity:.14,side:THREE.DoubleSide,depthWrite:false});
const colors=[
  {body:0x69bb91,belly:0xc0eed3,wing:0x58a88d,detail:0x3a8b77,iris:0x61b6be},
  {body:0x8daae6,belly:0xe0e9fb,wing:0x7b94db,detail:0x5768b3,iris:0x4d91dd},
  {body:0xd4b976,belly:0xf5dfad,wing:0xbd995e,detail:0x927a53,iris:0x91a873}
];
function add(parent,geometry,material,x,y,z,sx=1,sy=1,sz=1){
  const mesh=new THREE.Mesh(geometry,material);
  mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);mesh.castShadow=true;
  parent.add(mesh);return mesh;
}

/** Keeps the same rescue target root and markers used by Missions. */
export function buildHatchling(index){
  const c=colors[((index%colors.length)+colors.length)%colors.length];
  const mats={
    body:new THREE.MeshStandardMaterial({color:c.body,roughness:.76}),
    belly:new THREE.MeshStandardMaterial({color:c.belly,roughness:.83}),
    wing:new THREE.MeshStandardMaterial({color:c.wing,roughness:.69,side:THREE.DoubleSide,flatShading:true}),
    detail:new THREE.MeshStandardMaterial({color:c.detail,roughness:.62}),
    iris:new THREE.MeshBasicMaterial({color:c.iris})
  };
  const group=new THREE.Group(),root=new THREE.Group();group.add(root);
  const body=add(root,bodyGeo,mats.body,0,.06,.17,.94,.75,1.28);
  add(root,bodyGeo,mats.belly,0,-.19,-.34,.74,.48,.90);
  // Juvenile proportions: broad skull, round cheeks, short legs and soft horns.
  const head=new THREE.Group();head.position.set(0,.65,-.94);root.add(head);
  add(head,bodyGeo,mats.body,0,.02,0,.91,.79,.82);
  add(head,bodyGeo,mats.belly,0,-.24,-.57,.66,.30,.48);
  for(const side of [-1,1]){
    add(head,pawGeo,mats.body,side*.60,-.20,-.46,.31,.25,.29);
    const eye=new THREE.Group();eye.position.set(side*.52,.15,-.59);head.add(eye);
    // Ear fins and muzzle details share the head's opaque material batches.
    const ear=add(head,pawGeo,mats.detail,side*.81,.44,.15,.18,.35,.12);
    ear.rotation.z=-side*(.78+.19*index);ear.rotation.x=.34;
    const inner=add(head,pawGeo,mats.belly,side*.82,.47,.065,.09,.23,.07);
    inner.rotation.copy(ear.rotation);
    add(head,spotGeo,mats.detail,side*.2,-.106,-.965,.059,.044,.051);
    for(let spot=0;spot<2;spot++)
      add(head,spotGeo,mats.belly,side*(.708+spot*.09),-.235+spot*.053,-.72+spot*.04,.048,.04,.045);
    add(eye,eyeGeo,mats.detail,0,0,0,.255,.29,.135);
    add(eye,eyeGeo,whiteMat,0,0,-.035,.221,.245,.135);
    add(eye,eyeGeo,mats.iris,0,-.012,-.151,.158,.18,.067);
    add(eye,eyeGeo,pupilMat,0,-.018,-.206,.090,.128,.047);
    add(eye,eyeGeo,sparkleMat,-side*.047,.070,-.238,.040,.044,.025);
    (group.userData.eyes??=[]).push(eye);
    const horn=add(head,hornGeo,mats.detail,side*.49,.75,.23,.15,.34+.08*index,.17);
    horn.rotation.z=-side*.45;horn.rotation.x=-.20;
    // Four separate paws, not adult-length straight columns.
    for(const z of [-.69,.86]){
      add(root,pawGeo,mats.body,side*.65,-.50,z,.29,.30,.38);
      add(root,pawGeo,mats.detail,side*.65,-.73,z-.13,.29,.12,.31);
    }
  }
  for(const side of [-1,1]){
    const joint=new THREE.Group();joint.position.set(side*.77,.27,.15);root.add(joint);
    const membrane=new THREE.Mesh(wingGeo,mats.wing);membrane.scale.x=side;membrane.castShadow=true;joint.add(membrane);
    add(joint,hornGeo,mats.detail,side*1.25,.09,-.25,.10,.23,.11).rotation.z=-side*1.25;
    (group.userData.wings??=[]).push({w:joint,side});
  }
  const tail=new THREE.Group();tail.position.set(0,.02,1.22);root.add(tail);
  const tailSegment=add(tail,bodyGeo,mats.body,0,.05,.44,.27,.27,.80);
  tailSegment.rotation.x=-.18;
  const fin=add(tail,bodyGeo,mats.wing,0,.10,1.08,.34,.16,.43);
  fin.rotation.x=.25;
  for(let i=0;i<4;i++){
    const crest=add(root,hornGeo,mats.detail,0,.80-i*.06,-.58+i*.54,.16,.34-i*.035,.16);
    crest.rotation.x=-.30;
  }
  const glow=new THREE.MeshBasicMaterial({color:0xa5ffd0,transparent:true,opacity:.65,side:THREE.DoubleSide,depthWrite:false});
  const ring=new THREE.Mesh(ringGeo,glow);
  ring.rotation.x=.2;group.add(ring);
  const beam=new THREE.Mesh(beamGeo,beamMat);
  beam.position.y=7.5;group.add(beam);
  group.userData.name=['Trevo','Íris','Favo'][index];
  group.userData.ring=ring;group.userData.beam=beam;
  group.userData.rigidBatchedParts=batchRigidMeshes(root,{preserve:[body]}).removed+
    batchRigidMeshes(head).removed;
  group.userData.babyRig={root,body,head,tail,eyes:group.userData.eyes};
  return group;
}

export function animateHatchling(baby,time,dt,index,carried=false,dragon,trust=0){
  const rig=baby.userData.babyRig;
  if(!rig)return;
  const pose=hatchlingPose(time,index,carried);
  const ease=(value,target,speed=9)=>THREE.MathUtils.damp(value,target,speed,Math.max(0,dt));
  const {ring,beam}=baby.userData;
  ring.visible=beam.visible=!carried;
  const p=dragon?.group.position;
  let alert=false;
  if(p){
    const pos=baby.position,yaw=dragon.yaw??0;
    if(carried){
      rig.root.visible=true;
      // Follow behind the outer wing. Keep the side consistent through turns.
      const side=index===1?-1:1,back=6+Math.min(3,dragon.speed*.06);
      const x=p.x+Math.sin(yaw)*back+side*Math.cos(yaw)*5;
      const z=p.z+Math.cos(yaw)*back-side*Math.sin(yaw)*5;
      const y=p.y+2.8+Math.sin(time*3.5+index)*.45;
      if(Math.hypot(pos.x-x,pos.y-y,pos.z-z)>25)pos.set(x,y,z);
      else pos.set(ease(pos.x,x,10),ease(pos.y,y,8),ease(pos.z,z,10));
      baby.rotation.y=yaw;
      rig.root.rotation.z=ease(rig.root.rotation.z,(dragon.bank??0)*.6);
      rig.head.rotation.y=ease(rig.head.rotation.y,side*.32);
    }else{
      const distance=pos.distanceTo(p);
      // The remote beacon remains visible without animating an unseen rig.
      if(distance>145){rig.root.visible=false;return;}
      rig.root.visible=true;
      const near=distance<40&&dragon.riding;
      alert=near&&distance<18&&dragon.speed>12;
      if(near&&distance>1){
        const angle=Math.atan2(pos.x-p.x,pos.z-p.z)-baby.rotation.y;
        baby.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-5*dt));
      }
      rig.head.rotation.y=ease(rig.head.rotation.y,0);
      rig.root.rotation.z=ease(rig.root.rotation.z,0);
      ring.material.color.setHex(alert?0xff9955:trust>0?0xffe288:0xa5ffd0);
      ring.scale.setScalar(1-.38*trust);
      beam.visible=distance>18;
    }
  }
  rig.body.scale.y=ease(rig.body.scale.y,.75*pose.breath,5);
  rig.head.rotation.x=ease(rig.head.rotation.x,pose.headPitch+(alert?.28:0)-trust*.15);
  rig.head.rotation.z=ease(rig.head.rotation.z,pose.headRoll,5);
  rig.tail.rotation.y=ease(rig.tail.rotation.y,pose.tailYaw,6);
  for(const eye of rig.eyes)eye.scale.y=ease(eye.scale.y,pose.eyeOpen,11);
  for(const {w,side} of baby.userData.wings){
    w.rotation.z=ease(w.rotation.z,side*(.25+pose.wingFlap+(alert?.38:0)),8);
    w.rotation.x=ease(w.rotation.x,side*.09,6);
  }
}
