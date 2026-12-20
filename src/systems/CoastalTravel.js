import {ISLANDS} from '../world/config.js';
import {DOCKS,PORT_YAW,portPoint} from '../world/HarborRoutes.js';
import {moveWithCollisions,obstacleBlocks} from '../utils/collision.js';

export const LAUNCHES=[
  {name:'Gaivota',color:0x2699a1,cruise:21,turn:1.75},
  {name:'Faísca',color:0xbc4933,cruise:29,turn:1.23}
].map((spec,index)=>{
  const [u,v,,length]=DOCKS[4+index];
  const end=v+length/2;
  return {...spec,board:portPoint(u,end-1.7),moor:portPoint(u,end+3.7)};
});

// The mouths sit beyond the original shoreline, with a solid rear wall.
export const GROTTOES=ISLANDS.filter(i=>i.falls).map(i=>{
  const sign=i.falls,offset=sign>0?7:0;
  return {id:sign>0?'prisma':'ambar',name:sign>0?'Gruta do Prisma':'Gruta do Âmbar',
    x:i.x+sign*offset,z:i.z+sign*i.r,offset,sign,island:i.name,
    color:sign>0?0x53f4ff:0xffb450};
});
export function inGrotto(p,g){
  const depth=(p.z-g.z)*g.sign;
  return Math.abs(p.x-g.x)<5.65&&depth>0&&depth<16&&p.y<11.5;
}
export function readGrottoes(ids){
  return GROTTOES.filter(g=>Array.isArray(ids)&&ids.includes(g.id)).map(g=>g.id);
}
export function launchPose(spec){
  return {...spec.moor,yaw:PORT_YAW,speed:0};
}
const piers=DOCKS.map(([u,v,w,d])=>({...portPoint(u,v),radius:Math.hypot(w,d)/2,
  shape:'box',halfWidth:w/2,halfDepth:d/2,bottom:-3,top:1,angle:PORT_YAW}));
// A circular sweep allows a tight turn inside a grotto even at zero speed.
export function steerBoat(p,spec,input,dt,world,ownHull){
  const turn=input.axis('a','d'),throttle=-input.axis('w','s');
  p.yaw-=turn*dt*spec.turn*(1-.27*Math.abs(p.speed)/spec.cruise);
  const target=throttle*(throttle>0?spec.cruise:9);
  const change=dt*(target*p.speed<0?28:throttle?14:11);
  p.speed+=Math.max(-change,Math.min(change,target-p.speed));
  const delta={x:Math.sin(p.yaw)*p.speed*dt,z:Math.cos(p.yaw)*p.speed*dt};
  const clear=(x,z)=>Math.abs(x)<640&&Math.abs(z)<635&&world.heightAt(x,z)<-1.04;
  const reach=Math.hypot(delta.x,delta.z)+2.45;
  const obstacles=world.obstacleGrid.queryCircle(p.x,p.z,reach);
  const result=moveWithCollisions(p,delta,2.45,obstacles.concat(piers),clear,
    o=>o!==ownHull&&obstacleBlocks(o,.3,1.4));
  p.x=result.x;p.z=result.z;
  if(result.blocked)p.speed*=.22;
  return result.blocked;
}
