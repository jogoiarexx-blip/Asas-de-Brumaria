import * as THREE from 'three';
import { QUEST_DEFS,RING_POSITIONS,CRYSTAL_POSITIONS,TARGET_POSITIONS,HATCHLING_POSITIONS } from '../world/config.js';
import {rescueApproach,deliveryReady,RESCUE_HOVER_SECONDS,RESCUE_NEST} from './RescueRules.js';
import {buildHatchling,animateHatchling} from '../entities/HatchlingVisual.js';
export class Missions {
  constructor(scene,audio,onProgress,enemies=null,onAward=null) {
    this.scene=scene;this.audio=audio;this.onProgress=onProgress;this.enemies=enemies;this.onAward=onAward;
    this.stage=0;this.progress=0;this.rings=[];this.crystals=[];this.targets=[];this.hatchlings=[];
    this.carriedIndex=-1;this.rescueHold=0;this.rescueLastHint=-1;
    this.build();this.refreshVisible();
  }
  get quest() { return QUEST_DEFS[this.stage]??null; }
  get complete() { return this.stage>=QUEST_DEFS.length; }
  build() {
    const ringMat=new THREE.MeshBasicMaterial({color:0x7affdd,side:THREE.DoubleSide});
    const ringAccent=new THREE.MeshBasicMaterial({color:0xe9d782,side:THREE.DoubleSide});
    for(let i=0;i<RING_POSITIONS.length;i++){
      const [x,y,z]=RING_POSITIONS[i];const group=new THREE.Group();group.position.set(x,y,z);
      const ring=new THREE.Mesh(new THREE.TorusGeometry(7.6,.48,10,48),ringMat);group.add(ring);
      const outer=new THREE.Mesh(new THREE.TorusGeometry(8.6,.13,6,48),ringAccent);group.add(outer);
      const inner=new THREE.Mesh(new THREE.TorusGeometry(6.35,.09,5,48),ringAccent);group.add(inner);
      ring.rotation.z=i*.2;outer.rotation.z=i*.3;
      const dot=new THREE.Mesh(new THREE.SphereGeometry(.65,8,6),new THREE.MeshBasicMaterial({color:0xffe4a1}));dot.position.y=9.1;group.add(dot);
      // Face normal roughly along approach direction
      group.rotation.y=-(i*.42);
      this.scene.add(group);this.rings.push(group);
    }
    for(let i=0;i<CRYSTAL_POSITIONS.length;i++){
      const [x,y,z]=CRYSTAL_POSITIONS[i];const group=new THREE.Group();group.position.set(x,y,z);
      const mat=new THREE.MeshStandardMaterial({color:0x8ffff1,emissive:0x1a929a,emissiveIntensity:1.6,metalness:.22,roughness:.15});
      const crystal=new THREE.Mesh(new THREE.OctahedronGeometry(3.2,0),mat);group.add(crystal);
      for(let k=0;k<3;k++){
        const orbit=new THREE.Mesh(new THREE.TorusGeometry(4.8,.12,5,30),new THREE.MeshBasicMaterial({color:0xf0df8a}));
        orbit.rotation.x=(k+1)*.55;orbit.rotation.y=k*.45;group.add(orbit);
      }
      const beam=new THREE.Mesh(new THREE.CylinderGeometry(.13,.7,22,7,1,true),new THREE.MeshBasicMaterial({color:0x8affdf,transparent:true,opacity:.13,depthWrite:false,side:THREE.DoubleSide}));beam.position.y=10;group.add(beam);
      this.scene.add(group);this.crystals.push(group);
    }
    for(let i=0;i<TARGET_POSITIONS.length;i++){
      const [x,y,z]=TARGET_POSITIONS[i];const group=new THREE.Group();group.position.set(x,y,z);
      const shell=new THREE.Mesh(new THREE.IcosahedronGeometry(5,1),new THREE.MeshStandardMaterial({color:0x342947,emissive:0x5b285e,emissiveIntensity:.95,flatShading:true,roughness:.5}));group.add(shell);
      const core=new THREE.Mesh(new THREE.IcosahedronGeometry(2.2,1),new THREE.MeshBasicMaterial({color:0xec6ba0}));group.add(core);
      const orbit=new THREE.Mesh(new THREE.TorusGeometry(7,.42,6,32),new THREE.MeshBasicMaterial({color:0xe66da6,side:THREE.DoubleSide}));orbit.rotation.x=.45;group.add(orbit);
      for(let k=0;k<5;k++){
        const a=k*Math.PI*2/5;const shard=new THREE.Mesh(new THREE.TetrahedronGeometry(1.7),new THREE.MeshLambertMaterial({color:0x77517e}));
        shard.position.set(Math.sin(a)*7,Math.cos(a*2)*2,Math.cos(a)*7);group.add(shard);
      }
      this.scene.add(group);this.targets.push(group);
    }
    // Separate juvenile visual rig; rescue targets, marker and saved flags remain unchanged.
    for(let i=0;i<HATCHLING_POSITIONS.length;i++){
      const [x,y,z]=HATCHLING_POSITIONS[i];
      const group=buildHatchling(i);group.position.set(x,y,z);
      this.scene.add(group);this.hatchlings.push(group);
    }
    // Santuário visível apenas durante a operação de transporte dos filhotes.
    this.nest=new THREE.Group();this.nest.position.set(...RESCUE_NEST);
    const nestMat=new THREE.MeshBasicMaterial({color:0xb4ffe2,side:THREE.DoubleSide});
    const nestRing=new THREE.Mesh(new THREE.TorusGeometry(11,.32,7,36),nestMat);
    nestRing.rotation.x=Math.PI/2;this.nest.add(nestRing);
    const beacon=new THREE.Mesh(new THREE.CylinderGeometry(.15,1,18,6,1,true),
      new THREE.MeshBasicMaterial({color:0x74ffd6,transparent:true,opacity:.22,depthWrite:false,side:THREE.DoubleSide}));
    beacon.position.y=9;this.nest.add(beacon);this.scene.add(this.nest);
  }
  rescueDescription(){
    if(this.stage!==5)return null;
    if(this.carriedIndex>=0)return `${this.hatchlings[this.carriedIndex].userData.name} EM ESCOLTA · Volte ao círculo verde do Refúgio abaixo de 18 m/s (${this.progress}/3).`;
    return this.rescueHold>0?`APROXIMAÇÃO DELICADA · Mantenha voo estável e lento: ${Math.round(100*this.rescueHold/RESCUE_HOVER_SECONDS)}%`: 
      `Voe até o filhote, reduza para até 12 m/s e permaneça perto por 1,25 s. Depois leve-o ao Refúgio.`;
  }
  refreshVisible() {
    this.rings.forEach((g,i)=>g.visible=this.stage===1 && i===this.progress);
    this.crystals.forEach((g)=>g.visible=this.stage===2 && !g.userData.collected);
    this.targets.forEach((g)=>g.visible=this.stage===3 && !g.userData.destroyed);
    this.hatchlings.forEach((g,i)=>g.visible=this.stage===5 && (!g.userData.rescued));
    this.nest.visible=this.stage===5;
    this.enemies?.setActive(this.stage===4);
    this.onProgress?.();
  }
  award() {
    const name=this.quest?.title;
    this.stage++;this.progress=0;this.refreshVisible();this.audio.play('complete');this.onAward?.(this.stage-1);
    return name;
  }
  finishBond() { if(this.stage!==0)return false;this.award();return true; }
  trainingCompleted(){if(this.stage!==6)return false;this.award();return true;}
  enemyDefeated(){
    if(this.stage!==4)return false;
    this.progress++;this.audio.play('hit');
    if(this.progress>=3)this.award();else this.refreshVisible();
    return true;
  }
  hitTarget(index) {
    if(this.stage!==3||this.targets[index]?.userData.destroyed)return false;
    const target=this.targets[index];if(!target)return false;
    target.userData.destroyed=true;this.progress++;this.audio.play('hit');
    if(this.progress>=3)this.award();else this.refreshVisible();return true;
  }
  waypoint(dragon) {
    if(this.stage===0)return dragon.group.position;
    if(this.stage===1)return this.rings[this.progress]?.position??null;
    if(this.stage===2)return this.nearest(this.crystals.filter(g=>!g.userData.collected),dragon.group.position)?.position??null;
    if(this.stage===3)return this.nearest(this.targets.filter(g=>!g.userData.destroyed),dragon.group.position)?.position??null;
    if(this.stage===4)return this.enemies?.nearest(dragon.group.position)?.position??null;
    if(this.stage===5)return this.carriedIndex>=0?this.nest.position:this.nearest(this.hatchlings.filter(g=>!g.userData.rescued),dragon.group.position)?.position??null;
    return null;
  }
  snapshot(){
    return {stage:this.stage,progress:this.progress,
      crystals:this.crystals.map(g=>!!g.userData.collected),
      targets:this.targets.map(g=>!!g.userData.destroyed),
      hatchlings:this.hatchlings.map(g=>!!g.userData.rescued),carriedIndex:this.carriedIndex,rescueHold:this.rescueHold,
      enemies:this.enemies?.enemies.map(e=>e.health)??[3,3,3]};
  }
  restore(data){
    this.stage=Math.min(7,Math.max(0,data.stage));this.progress=data.progress;
    this.carriedIndex=this.stage===5&&Number.isInteger(data.carriedIndex)&&data.carriedIndex>=0&&data.carriedIndex<this.hatchlings.length&&!data.hatchlings?.[data.carriedIndex]?data.carriedIndex:-1;
    this.rescueHold=this.stage===5&&Number.isFinite(data.rescueHold)?Math.max(0,Math.min(RESCUE_HOVER_SECONDS,data.rescueHold)):0;
    this.crystals.forEach((g,i)=>g.userData.collected=!!data.crystals[i]);
    this.targets.forEach((g,i)=>g.userData.destroyed=!!data.targets[i]);
    this.hatchlings.forEach((g,i)=>g.userData.rescued=!!data.hatchlings[i]);
    this.enemies?.enemies.forEach((e,i)=>{e.health=data.enemies[i];e.alive=e.health>0;});
    this.refreshVisible();
  }
  nearest(groups,position) {let best=null,smallest=Infinity;for(const group of groups){const d=group.position.distanceToSquared(position);if(d<smallest){smallest=d;best=group;}}return best;}
  update(dt,time,dragon,onToast) {
    const pos=dragon.group.position;
    if(this.stage===1 && dragon.riding) {
      const ring=this.rings[this.progress];
      if(ring && pos.distanceTo(ring.position)<10.2){this.progress++;this.audio.play('pickup');onToast(`Aro atravessado · ${this.progress}/5`);
        if(this.progress>=5){this.award();onToast('Missão concluída! Agora encontre as runas.');}else this.refreshVisible();}
    }
    if(this.stage===2 && dragon.riding) {
      for(const crystal of this.crystals) if(!crystal.userData.collected && pos.distanceTo(crystal.position)<9.5){
        crystal.userData.collected=true;this.progress++;this.audio.play('pickup');onToast(`Cristal resgatado · ${this.progress}/3`);
        if(this.progress>=3){this.award();onToast('Sopro de fogo liberado! Use F.');}else this.refreshVisible();break;
      }
    }
    let approaching=null;
    if(this.stage===5){
      if(this.carriedIndex>=0){
        const carried=this.hatchlings[this.carriedIndex];
        if(deliveryReady({distance:pos.distanceTo(this.nest.position),speed:dragon.speed,riding:dragon.riding})){
          carried.userData.rescued=true;carried.visible=false;this.carriedIndex=-1;this.rescueHold=0;
          this.progress++;this.audio.play('rescue');onToast(`Filhote entregue em segurança · ${this.progress}/3`,5);
          if(this.progress>=3){this.award();onToast('Todos os filhotes estão seguros no Refúgio! Retorne à vila.',6);}
          else this.refreshVisible();
          this.onProgress?.();this.onCheckpoint?.();
        }
      }else if(dragon.riding){
        const baby=this.nearest(this.hatchlings.filter(g=>!g.userData.rescued),pos);
        approaching=baby;
        const distance=baby?pos.distanceTo(baby.position):Infinity;
        this.rescueHold=rescueApproach({distance,speed:dragon.speed,riding:dragon.riding,dt,hold:this.rescueHold});
        if(baby && this.rescueHold>=RESCUE_HOVER_SECONDS){
          this.carriedIndex=this.hatchlings.indexOf(baby);this.rescueHold=0;
          this.audio.play('pickup');onToast(`${baby.userData.name} está seguindo você! Volte ao círculo verde do Refúgio.`,6);
          this.onProgress?.();this.onCheckpoint?.();
        }
      }else this.rescueHold=0;
    }
    this.hatchlings.forEach((baby,i)=>{if(!baby.visible)return;
      baby.userData.ring.rotation.z+=dt*.5;
      animateHatchling(baby,time,dt,i,i===this.carriedIndex,dragon,
        baby===approaching?this.rescueHold/RESCUE_HOVER_SECONDS:0);
      if(i!==this.carriedIndex)baby.position.y=HATCHLING_POSITIONS[i][1]+Math.sin(time*2+i)*1.2;
    });
    if(this.nest.visible)this.nest.children[0].rotation.z+=dt*.22;
    this.rings.forEach((ring,i)=>{if(ring.visible){ring.rotation.z+=dt*.16;ring.scale.setScalar(1+Math.sin(time*2.5)*.025);}});
    this.crystals.forEach((crystal,i)=>{if(crystal.visible){crystal.rotation.y+=dt*.5;crystal.children[0].rotation.z+=dt*.4;}});
    this.targets.forEach((target,i)=>{if(target.visible){target.rotation.y+=dt*.35;target.children[1].scale.setScalar(1+Math.sin(time*4+i)*.12);}});
  }
}
