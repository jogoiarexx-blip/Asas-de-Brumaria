import {MOUNTAIN_EXIT} from './ExpeditionRules.js';
import {FLOCKS,NESTS,REVEAL_RADIUS} from './MountainSurvey.js';

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const portal={id:'portal',label:'Portal de volta',point:MOUNTAIN_EXIT,ink:'#84f5ea',
  hint:'Passe pelo aro azul a oeste, a '+MOUNTAIN_EXIT.y+' m de altura.'};

// This object belongs to the loaded region. Only keep an ID, never references
// to moving targets between HUD ticks. Default to the campaign on each visit.
export class MountainRoutes {
  constructor(){this.selected=null;}

  resolve(region,position,cycle=false){
    const {progress,wildlife,passes}=region;
    const survey=wildlife.survey;
    const choices=[];
    if(progress.phase==='boats'){
      const index=progress.boatHealth.findIndex(h=>h>0);
      if(index!==-1)choices.push({id:'mission',label:'Navio '+(index+1),point:region.boats[index].position,
        ink:'#ffb28d',combat:true});
    }else if(progress.phase==='boss'){
      choices.push({id:'mission',label:'Colossal',point:region.boss.position,ink:'#ff86a1',combat:true});
    }
    if(progress.phase==='return')choices.push(portal);
    wildlife.leaders.forEach((leader,i)=>{
      if(survey.flocks[i])return;
      choices.push({id:'flock'+i,label:'Bando '+FLOCKS[i].name,ink:FLOCKS[i].ink,point:leader,
        hint:'Voe na direção do líder por 2 s, a até 34 m dele.'});
    });
    wildlife.nests.forEach((nest,i)=>{
      if(survey.nests[i])return;
      // Lead the player to a search area. Only reveal the eggs at the same
      // distance as the halo and radar, preserving the discovery mechanic.
      const hidden=distance(position,nest)>REVEAL_RADIUS;
      const point=hidden?{x:nest.x-32,z:nest.z+24,y:90}:{x:nest.x,z:nest.z,y:nest.y+8};
      choices.push({id:'nest'+i,label:(hidden?'Busca · ':'Ninho · ')+NESTS[i].name,
        ink:'#ffdf86',point,hint:hidden?'Sobrevoe a área e procure o círculo dourado.':'Passe baixo sobre os ovos dentro do círculo dourado.'});
    });
    passes.forEach((pass,i)=>{
      if(survey.crossed[i])return;
      const run=survey.crossing?.index===i?survey.crossing:null;
      const entry=position.x<(pass.west+pass.east)/2?pass.west:pass.east;
      choices.push({id:'pass'+i,label:pass.name,ink:pass.ink,point:{x:run?run.exit:entry,y:pass.altitude,z:pass.z},
        hint:run?'Continue até a outra abertura.':'Alinhe-se a '+pass.altitude+' m e atravesse a gruta sem pousar.'});
    });
    if(progress.phase!=='return')choices.push(portal);
    let index=choices.findIndex(route=>route.id===this.selected);
    if(index<0)index=0;
    if(cycle)index=(index+1)%choices.length;
    this.selected=choices[index].id;
    return choices[index];
  }
}
