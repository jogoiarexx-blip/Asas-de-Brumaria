import {CAVE_TRIAL} from './MountainSurvey.js';

// The survey save slots stay in their original order. The race follows the
// north coast, then descends along the eastern face to the southern gallery.
const route=[[0,1],[2,1],[1,-1]];
const gateRadius=9;

export class CaveTrial {
  constructor(passes,beacon){
    this.legs=route.map(([index,dir])=>{
      const pass=passes[index];
      const mouth=x=>({x,y:pass.altitude,z:pass.z});
      const entry=mouth(dir>0?pass.west:pass.east);
      return {pass,dir,entry,approach:mouth(entry.x-dir*55),exit:mouth(dir>0?pass.east:pass.west)};
    });
    this.beacon=beacon;
    const {x,y,z}=beacon.position;
    this.home={x,y,z};
    this.active=false;
  }
  get leg(){return this.legs[this.completed];}
  get target(){return this.inside?this.leg.exit:this.leg.entry;}
  // Aim upstream of the entrance so the pilot has room to bank and level out.
  waypoint(position){
    const {entry,approach,dir}=this.leg;
    if(!this.inside&&(Math.abs(position.z-entry.z)>20||(position.x-entry.x)*dir>=0))return approach;
    return this.target;
  }
  pointTo(p,color){
    this.beacon.position.set(p.x,p.y,p.z);
    this.beacon.material.color.setHex(color);
  }
  start(){
    this.active=true;this.running=false;this.inside=false;
    this.elapsed=0;this.completed=0;this.lastX=null;
    this.pointTo(this.target,this.leg.pass.accent);
  }
  stop(){
    this.active=false;this.running=false;this.inside=false;
    this.pointTo(this.home,0x8bf2e9);
  }
  fail(message){
    this.stop();
    return {message};
  }
  update(dt,dragon){
    if(!this.active)return null;
    const {x,y,z}=dragon.group.position;
    if(!dragon.riding||!dragon.airborne)return this.fail('Pouso encerrou a prova. Tente de novo em voo.');
    if(this.running){
      this.elapsed+=dt;
      if(this.elapsed>CAVE_TRIAL.seconds)return this.fail('Tempo esgotado nas Três Grutas.');
      if(Math.hypot(x-this.lastX,y-this.lastY,z-this.lastZ)>12)
        return this.fail('Voo interrompido. Reinicie a prova.');
    }
    const {dir,pass,entry,exit}=this.leg;
    const previous=this.lastX;
    this.lastX=x;this.lastY=y;this.lastZ=z;
    const lateral=Math.abs(z-pass.z),vertical=Math.abs(y-pass.altitude);
    const through=previous!==null&&Math.abs(x-previous)<=12&&(previous-this.target.x)*dir<0&&
      (x-this.target.x)*dir>=0&&Math.hypot(lateral,vertical)<=gateRadius;
    if(!this.inside){
      if(!through)return null;
      this.inside=true;this.running=true;
      this.pointTo(exit,0xffda79);
      return null;
    }
    if(!through){
      if(lateral>14||vertical>12||(x-entry.x)*dir< -6||(x-exit.x)*dir>3){
        this.inside=false;this.pointTo(entry,pass.accent);
        return {message:'Aro perdido. Volte à entrada de '+pass.name+'.'};
      }
      return null;
    }
    this.inside=false;
    this.completed++;
    if(this.completed===this.legs.length){
      const ms=Math.max(1,Math.round(this.elapsed*1000));
      this.stop();
      return {ms};
    }
    this.pointTo(this.target,this.leg.pass.accent);
    return {message:pass.name+' concluída · Siga para '+this.leg.pass.name};
  }
}
