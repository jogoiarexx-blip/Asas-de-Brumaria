import * as THREE from 'three';
import {stretchPointOnIsland} from '../world/IslandLayout.js';
import {limitedTurn,pursuitYaw,shortestAngle} from '../systems/combatMath.js';
import {approach,clamp} from '../utils/math.js';
import {actorVisualLevel,shouldAnimateActor,enemySimulationStep} from '../systems/ActorLOD.js';
import {dragonMeshVisibility} from '../systems/DragonMeshLOD.js';
import {batchRigidMeshes} from '../utils/rigBatch.js';
import {enemyCombatPlan,STYLES,aimStep} from '../systems/EnemyTactics.js';
import {buildDragonProxy} from './DragonProxy.js';
import {pushScallopedFan,membraneFromTriangles,boneBetween} from './WingGeometry.js';

// Malha leve e original, com asas de duas juntas, cauda articulada e cabeça animada.
function enemyModel(color,accent,index) {
  const root=new THREE.Group();
  const main=new THREE.MeshStandardMaterial({color,roughness:.7,flatShading:true});
  const dark=new THREE.MeshStandardMaterial({color:0x292034,roughness:.82,flatShading:true});
  const wingSkin=new THREE.MeshStandardMaterial({color:accent,roughness:.75,side:THREE.DoubleSide,flatShading:true});
  const eye=new THREE.MeshStandardMaterial({color:0xffd3b1,emissive:0xf76ea2,emissiveIntensity:.5,roughness:.4});
  const add=(parent,geometry,material,x,y,z,sx=1,sy=1,sz=1)=>{
    const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);
    mesh.castShadow=true;parent.add(mesh);return mesh;
  };
  add(root,new THREE.SphereGeometry(1,10,8),main,0,0,.15,1.25,.78,2.2);
  add(root,new THREE.SphereGeometry(1,10,8),dark,0,-.2,-1,.75,.47,1.2);
  const head=new THREE.Group();head.position.set(0,.38,-2);root.add(head);
  add(head,new THREE.SphereGeometry(1,10,8),main,0,.32,-.6,.72,.64,1.05);
  add(head,new THREE.ConeGeometry(.49,1.1,6),main,0,.02,-1.43,.85,1,.9).rotation.x=-Math.PI/2;
  for(const side of [-1,1]){
    add(head,new THREE.SphereGeometry(.17,8,6),eye,side*.58,.55,-.85);
    const horn=add(head,new THREE.ConeGeometry(.16,.91,5),dark,side*.53,.95,-.3);horn.rotation.z=-side*[.7,.22,.46][index];
    horn.rotation.x=[.28,.85,-.16][index];
    horn.scale.y=[.84,1.68,1.26][index];
    add(root,new THREE.SphereGeometry(1,9,7),main,side*.85,-.61,1.1,.43,.65,.65);
  }
  const wings=[];
  for(const side of [-1,1]){
    const wing=new THREE.Group();wing.position.set(side*.95,.52,.05);root.add(wing);
    const elbow=new THREE.Group();elbow.position.set(side*2.45,.12,-.4);wing.add(elbow);
    // v1.7.2: cada segmento da asa é um leque de membrana com borda
    // recortada e ossos dos dedos (antes: polígonos lisos de 5 pontos).
    const wingShape=(points,parent,depth,fingers=[])=>{
      const mirrored=points.map(p=>[side*p[0],p[1],p[2]]);
      const mesh=new THREE.Mesh(membraneFromTriangles(pushScallopedFan([],mirrored[0],mirrored.slice(1),depth)),wingSkin);
      mesh.castShadow=true;parent.add(mesh);
      for(const index of fingers)parent.add(boneBetween(mirrored[0],mirrored[index],dark,.075,.03));
    };
    wingShape([[0,0,0],[1.1,.05,-.5],[2.55,0,-.68],[1.85,-.14,1.45],[.6,-.18,1.08]],wing,[0,.14,.2,0],[3]);
    wingShape([[0,0,0],[2.7,.2,-1.75],[3.3,.1,-.7],[3.05,.02,.5],[2.2,-.18,1.7],[1.45,-.16,1.78],[.8,-.13,1.2]],elbow,[.1,.18,.2,.2,.16],[1,2,3,4,5]);
    const beam=add(wing,new THREE.CylinderGeometry(.11,.19,2.6,5),main,side*1.18,.12,-.22);
    beam.rotation.z=side*Math.PI/2;
    wings.push({wing,elbow,side});
  }
  const tail=[];let tailParent=root;
  for(let i=0;i<4;i++){
    const joint=new THREE.Group();joint.position.set(0,i===0?-.15:0,i===0?1.7:.78);tailParent.add(joint);
    add(joint,new THREE.SphereGeometry(1,7,6),i===3?dark:main,0,0,.34,.45-i*.085,.32-i*.045,.7);
    tail.push(joint);tailParent=joint;
  }
  const tip=add(tailParent,new THREE.ConeGeometry(.45,1.25,3),wingSkin,0,0,.92);tip.rotation.x=Math.PI/2;
  for(let i=0;i<4;i++){
    const height=index===2?1.42-i*.22:index===1?.72:.48;
    const spine=add(root,new THREE.ConeGeometry(.22,height,4),dark,0,.58+height*.29,-.5+i*.65);
    spine.rotation.x=index===2?.44:.22;
  }
  // v1.7.2: pescoço, mandíbula, placas no ventre, garras e crista de cauda.
  const neck=add(root,new THREE.CylinderGeometry(.5,.78,1.3,7),main,0,.22,-1.55);neck.rotation.x=-1.2;
  add(head,new THREE.SphereGeometry(1,8,6),dark,0,-.08,-.95,.5,.2,.85);
  for(const side of [-1,1]){
    const brow=add(head,new THREE.ConeGeometry(.12,.5,4),dark,side*.5,.78,-.95);brow.rotation.set(-.9,0,-side*.35);
    const fang=add(head,new THREE.ConeGeometry(.06,.26,4),eye,side*.24,-.2,-1.7);fang.rotation.x=Math.PI;
    for(let claw=0;claw<3;claw++){
      const nail=add(root,new THREE.ConeGeometry(.07,.34,4),dark,side*(.72+claw*.13),-1.2,1.02+claw*.03);nail.rotation.x=Math.PI;
    }
  }
  for(let i=0;i<5;i++)add(root,new THREE.BoxGeometry(.78-i*.07,.1,.34),wingSkin,0,-.64+Math.abs(i-2)*.05,-.9+i*.5);
  for(let i=0;i<3;i++){const fin=add(tail[i],new THREE.ConeGeometry(.14,.5-i*.08,4),dark,0,.3-i*.03,.35);fin.rotation.x=-.25;}
  // Wing markings and layered horn ridges create distinct enemy silhouettes.
  const stripeGeo=new THREE.PlaneGeometry(1.55,.21);
  const stripeMat=new THREE.MeshBasicMaterial({color:accent,side:THREE.DoubleSide,transparent:true,opacity:.55,depthWrite:false});
  for(const {wing,side} of wings){
    for(let stripe=0;stripe<2;stripe++){
      const mark=add(wing,stripeGeo,stripeMat,side*(1.1+stripe*.56),.12,-.44+stripe*.32,.7,.9,.9);
      mark.rotation.set(-.23,side*.22,side*.15);mark.castShadow=false;
    }
  }
  let merged=0;
  for(const pivot of [root,head,...wings.map(w=>w.elbow)])merged+=batchRigidMeshes(pivot).removed;
  root.userData.rigidBatchedParts=merged;
  // At 280 m / 512 texels, tiny details are smaller than a shadow texel.
  // Keep the body, head, both articulated membranes and tail casting.
  const fineShadows=[];
  root.traverse(m=>{
    if(!m.castShadow||!m.isMesh)return;
    if(m.material===main&&(m.parent===root||m.parent===head||tail.includes(m.parent)))return;
    if(m.material===wingSkin&&wings.some(w=>m.parent===w.wing||m.parent===w.elbow))return;
    if(m.parent===tail[3]&&m.material===dark)return;
    fineShadows.push(m);
  });
  return {root,head,wings,tail,eye,fineShadows};
}
export const ENEMY_SPAWNS=[
  {x:-67,y:39,z:-177,color:0x774e6d,accent:0xb35c8e},
  {x:200,y:46,z:24,color:0x703b37,accent:0xce7d58},
  {x:-153,y:43,z:130,color:0x504f77,accent:0x8886cd}
].map((enemy,i)=>{
  const island=['Ilha das Cascatas','Ilha do Farol','Ilha da Névoa'][i];
  const [x,y,z]=stretchPointOnIsland([enemy.x,enemy.y,enemy.z],island);
  return {...enemy,x,y,z};
});
export class EnemyDragon {
  constructor(scene,world,data,index){
    this.world=world;this.index=index;this.style=STYLES[index%STYLES.length];this.aimTime=0;
    this.anchor=new THREE.Vector3(data.x,data.y,data.z);
    this.group=new THREE.Group();this.model=enemyModel(data.color,data.accent,index);this.group.add(this.model.root);
    this.proxy=buildDragonProxy(data.color,data.accent,{enemy:true});this.proxy.visible=false;this.group.add(this.proxy);
    this.scratchDestination=new THREE.Vector3();this.scratchDirection=new THREE.Vector3();
    this.scratchMuzzle=new THREE.Vector3();this.scratchPredicted=new THREE.Vector3();
    this.group.position.copy(this.anchor);this.group.visible=false;scene.add(this.group);
    this.yaw=index*2.0;this.group.rotation.y=this.yaw;
    this.speed=16;this.health=3;this.maxHealth=3;this.alive=true;this.active=false;
    this.state='patrol';this.phase=index*2.3;this.fireCooldown=2+index*.55;
    this.hurtPulse=0;this.evadeTime=0;this.tactic='patrol';this.decisionTimer=0;this.visualLevel='full';this.simulationCarry=0;
  }
  setActive(value){if(!value){this.aimTime=0;this.simulationCarry=0;}this.active=value;this.group.visible=value&&this.alive&&this.visualLevel!=='hidden';}
  setDetail(observer,tier,camera,forward){
    const detailed=tier==='quality';
    if(this.detailedShadows!==detailed){
      for(const part of this.model.fineShadows)part.castShadow=detailed;
      this.detailedShadows=detailed;
    }
    this.visualLevel=actorVisualLevel(observer,this.group.position,camera,forward,tier,'enemy');
    const visibility=dragonMeshVisibility(this.visualLevel);
    this.model.root.visible=visibility.high;
    this.proxy.visible=visibility.low;
    this.group.visible=this.active&&this.alive&&this.visualLevel!=='hidden';
  }
  takeHit(amount=1){
    if(!this.active||!this.alive)return false;
    this.health=Math.max(0,this.health-Math.max(0,amount));this.hurtPulse=.42;this.evadeTime=1.15;
    // Cancel a nearly released salvo when hit; defensive movement takes priority.
    this.aimTime=0;this.fireCooldown=Math.max(this.fireCooldown,.48);
    if(this.health<=0){this.alive=false;this.group.visible=false;return true;}
    return false;
  }
  get position(){return this.group.position;}
  update(dt,time,player,onShot){
    if(!this.active||!this.alive)return;
    this.fireCooldown-=dt;this.hurtPulse=Math.max(0,this.hurtPulse-dt);
    this.evadeTime=Math.max(0,this.evadeTime-dt);
    const origin=this.group.position,p=player.group.position;
    const distance=origin.distanceTo(p);
    this.state=player.riding&&distance<153?'chase':'patrol';
    const plan=enemyCombatPlan({distance:this.state==='chase'?distance:Infinity,health:this.health,evadeTime:this.evadeTime,index:this.index,time});
    this.tactic=plan.mode;
    const destination=this.scratchDestination;
    if(this.state==='chase'){
      const direction=this.scratchDirection.subVectors(p,origin).normalize();
      destination.copy(p).addScaledVector(direction,-plan.retreat);
      const flank=plan.mode==='flank'?plan.flank*this.style.flank:plan.flank;
      destination.x-=direction.z*flank;destination.z+=direction.x*flank;
      destination.y=p.y+Math.sin(time*1.1+this.phase)*6+this.style.altitude*clamp((distance-20)/48,0,1);
    } else {
      const a=time*.23+this.phase;
      destination.set(this.anchor.x+Math.cos(a)*40,this.anchor.y+Math.sin(a*1.6)*9,this.anchor.z+Math.sin(a)*40);
    }
    const intendedYaw=pursuitYaw(origin,destination);
    this.yaw=limitedTurn(this.yaw,intendedYaw,dt*(this.state==='chase'?1.2:.76));
    this.group.rotation.y=this.yaw;
    const desiredSpeed=plan.mode==='flank'&&this.health>1?this.style.speed:plan.speed;
    this.speed=approach(this.speed,desiredSpeed,dt*9);
    origin.x=clamp(origin.x-Math.sin(this.yaw)*this.speed*dt,-700,650);
    origin.z=clamp(origin.z-Math.cos(this.yaw)*this.speed*dt,-700,700);
    const floor=this.world.heightAt(origin.x,origin.z)+15;
    origin.y=THREE.MathUtils.damp(origin.y,Math.max(floor,clamp(destination.y,22,88)),1.25,dt);
    // Lock a lead point once. The player can dodge after the tell or cancel
    // the charge with a hit. No retargeting at the instant of release.
    const wasAiming=this.aimTime>0;
    const angle=shortestAngle(pursuitYaw(origin,p)-this.yaw);
    this.aimTime=aimStep(this.aimTime,dt,this.style,distance,angle,
      this.state==='chase'&&this.fireCooldown<=0&&this.evadeTime<=0);
    if(!wasAiming&&this.aimTime>0){
      const lead=Math.min(this.style.lead,distance/70);
      this.scratchPredicted.copy(p).addScaledVector(player.forward(),player.speed*lead);
      this.scratchPredicted.y+=.4;
    }
    // The low-detail proxy has no joints. Never animate the hidden rig.
    if(this.model.root.visible&&shouldAnimateActor(this.visualLevel,dt)){
      const {root,wings,head,tail,eye}=this.model;
      const charging=this.aimTime>0;
      eye.emissiveIntensity=charging?1.4+Math.sin(time*25)*.38:.45+this.hurtPulse*1.45;
      root.rotation.z=THREE.MathUtils.damp(root.rotation.z,-shortestAngle(intendedYaw-this.yaw)*.20,2.8,dt);
      root.rotation.x=Math.sin(time*2+this.phase)*.04-this.hurtPulse*.28;
      root.position.y=Math.sin(time*5+this.phase)*.15;
      root.scale.setScalar(1+this.hurtPulse*.23);
      wings.forEach(({wing,elbow,side})=>{
        wing.rotation.z=side*(.15+Math.sin(time*7.1+this.phase)*.38);
        elbow.rotation.z=side*(-.12+Math.sin(time*7.1+this.phase-.7)*.18);
      });
      tail.forEach((joint,i)=>joint.rotation.y=Math.sin(time*3-this.phase-i*.6)*(.11+i*.025));
      head.rotation.x=Math.sin(time*3.5+this.phase)*.06+(charging?.24*this.aimTime/this.style.windup:0);
    }
    if(this.aimTime>=this.style.windup){
      this.aimTime=0;this.fireCooldown=2.7+this.index*.38-this.style.windup;
      const muzzle=this.scratchMuzzle.copy(origin);
      muzzle.x-=Math.sin(this.yaw)*4.6;muzzle.y+=1.1;muzzle.z-=Math.cos(this.yaw)*4.6;
      const direction=this.scratchDirection.subVectors(this.scratchPredicted,muzzle);
      if(direction.lengthSq()>1&&Math.abs(shortestAngle(pursuitYaw(muzzle,this.scratchPredicted)-this.yaw))<1.2)
        onShot(muzzle,direction.normalize(),this);
    }
  }
}
// Squadrons and island guardians use the same patrol clock. Distance is
// checked every frame so crossing the safe perimeter immediately wakes AI.
export function updateSentinel(enemy,dt,time,dragon,onShot,tier='balanced'){
  if(!enemy.active||!enemy.alive)return;
  const distance=enemy.position.distanceTo(dragon.group.position);
  const step=enemySimulationStep(distance,enemy.simulationCarry,dt,tier,enemy.visualLevel==='hidden');
  enemy.simulationCarry=step.carry;
  if(step.run)enemy.update(step.dt,time,dragon,onShot);
}

export class EnemySquad {
  constructor(scene,world){
    this.enemies=ENEMY_SPAWNS.map((data,i)=>new EnemyDragon(scene,world,data,i));
    this.active=false;
  }
  setActive(value){if(!value)this.aimTime=0;this.active=value;this.enemies.forEach(e=>e.setActive(value));}
  get alive(){return this.enemies.filter(e=>e.alive);}
  nearest(position){
    let best=null,dist=Infinity;
    for(const e of this.alive){const d=e.position.distanceToSquared(position);if(d<dist){dist=d;best=e;}}
    return best;
  }
  setDetail(observer,tier,camera,forward){
    this.detailTier=tier;
    for(const enemy of this.enemies)
      if(enemy.active&&enemy.alive)enemy.setDetail(observer,tier,camera,forward);
  }
  update(dt,time,dragon,onShot){
    if(!this.active)return;
    for(const enemy of this.enemies)updateSentinel(enemy,dt,time,dragon,onShot,this.detailTier);
  }
}
