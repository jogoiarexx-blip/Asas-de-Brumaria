import {clamp} from '../utils/math.js';

// Open water, clear of the coastal circuit, the harbor and both tunnel mouths.
export const THERMALS=Object.freeze([
  {x:180,z:-120,r:32,top:84},
  {x:-96,z:-260,r:38,top:96},
  {x:-306,z:154,r:36,top:88},
  {x:94,z:350,r:34,top:92},
  {x:871,z:107,r:30,top:94}
]);
const ramp=(x,a,b)=>{
  const t=clamp((x-a)/(b-a),0,1);
  return t*t*(3-2*t);
};

export function thermalLift({x,y,z},speed){
  if(!(speed>8&&y>=2.7&&y<96))return 0;
  for(const column of THERMALS){
    const dx=x-column.x,dz=z-column.z;
    const radius2=(dx*dx+dz*dz)/(column.r*column.r);
    if(radius2<1){
      return 17*(1-ramp(radius2,.1,1))*ramp(speed,8,16)*(1-ramp(y,column.top-19,column.top));
    }
  }
  return 0;
}

// Stop accelerating before the pullout. A deliberate slow descent still lands.
export function diveStrength(clearance,speed){
  return ramp(clearance,13,34)*ramp(speed,13,26);
}
export function descentTarget(normal,dive,clearance,water){
  const limit=water?Math.max(0,clearance)*3:7;
  const safeRate=Math.sqrt(2*39*Math.max(0,clearance-4));
  return -Math.min(Math.abs(normal)+15*dive,Math.max(Math.min(7,limit),safeRate));
}

// Gain only from actual lost altitude. The reserve decays in m/s per second.
export function carrySpeed(previous,drop,dive,dt,brake,collision){
  if(brake||collision)return 0;
  if(!(dt>0&&Number.isFinite(dt)))return previous;
  const gain=.34*clamp(drop,0,35*dt)*dive;
  return clamp(previous+gain-(gain>0?0:4.5*dt),0,18);
}
export function skimStrength(speed,y,ground){
  if(!(ground<-.9&&y>=2.65&&y<6&&speed>16))return 0;
  return ramp(speed,16,32)*(1-ramp(y,3.1,6));
}
