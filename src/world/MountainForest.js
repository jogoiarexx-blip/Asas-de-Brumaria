import {NESTS} from '../systems/MountainSurvey.js';
import {BOAT_POSITIONS} from '../systems/ExpeditionRules.js';

// Seeded jitter on a grid keeps the same clearings on every visit.
export function forestLayout(heightAt,rocks){
  let seed=3189;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const trees=[];
  for(let u=899;u<1190;u+=5.5)for(let v=-132;v<140;v+=5.5){
    const x=u+random()*3.7,z=v+random()*3.7,y=heightAt(x,z);
    if(y<3||y>39||Math.hypot(heightAt(x+1,z)-y,heightAt(x,z+1)-y)>1.02)continue;
    const patch=Math.sin(x*.093)+Math.sin(z*.124)+Math.cos((x-z)*.067);
    if(patch+random()*1.7<.25)continue;
    if(rocks.some(r=>Math.hypot(x-r.x,z-r.z)<r.radius+3))continue;
    if(BOAT_POSITIONS.some(([bx,,bz])=>Math.abs(x-bx)<13&&z>=bz-15&&z<bz+80))continue;
    if(NESTS.some(n=>Math.hypot(x-n.x,z-n.z)<17))continue;
    // Low passes through the clearings from the seaward slopes.
    if((x<951&&Math.abs(z+30)<9)||(z<-109&&Math.abs(x-1084)<9)||(z>51&&Math.abs(x-1104)<9))continue;
    const size=(1.1+random()*1.22)*(1-Math.max(0,y-26)*.022);
    trees.push({x,y,z,size,angle:random()*6.283,tint:random()});
  }
  return trees;
}
