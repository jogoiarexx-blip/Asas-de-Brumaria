import {enemyFlank} from './AerialCombat.js';
/** Stateless enemy decision-making. The existing patrol/chase systems still
 * control quests and hitboxes; this only alters movement targets. */
export function enemyCombatPlan({distance=Infinity,health=3,evadeTime=0,index=0,time=0}={}){
 if(!Number.isFinite(distance)||distance>=153)return {mode:'patrol',flank:0,retreat:0,speed:16};
 if(Number.isFinite(evadeTime)&&evadeTime>0){
   const side=(index%2===0?1:-1);
   return {mode:'evade',flank:side*(13+Math.min(7,evadeTime*5)),retreat:8,speed:26};
 }
 if(distance<26)return {mode:'retreat',flank:enemyFlank(distance,time,index),retreat:32,speed:13};
 if(health<=1)return {mode:'flank',flank:enemyFlank(distance,time,index)*1.3,retreat:4,speed:27};
 return {mode:'flank',flank:enemyFlank(distance,time,index),retreat:2,speed:25};
}

// A full warning precedes every shot, including the first one after a chase.
export const STYLES=[
  {name:'Batedor',speed:29,flank:.6,altitude:-3,windup:.7,lead:.4},
  {name:'Mergulhador',speed:25,flank:1,altitude:14,windup:.95,lead:.28},
  {name:'Caçador',speed:23,flank:1.55,altitude:3,windup:.85,lead:.58}
];
export function aimStep(previous,dt,style,distance,angle,ready){
  if(!ready||distance<=14||distance>=105||Math.abs(angle)>(previous>0?.68:.3))return 0;
  return Math.min(style.windup,previous+Math.min(.1,Math.max(0,dt)));
}
