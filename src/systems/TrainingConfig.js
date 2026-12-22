import {stretchPointOnIsland} from '../world/IslandLayout.js';
import {ISLANDS} from '../world/config.js';
import {THERMALS} from '../entities/FlightFlow.js';

// Keep the final lap anchored to the actual islands as the map evolves.
const above=(index,y)=>[ISLANDS[index].x,y,ISLANDS[index].z];
const lift=(index,y)=>[THERMALS[index].x,y,THERMALS[index].z];
export const CUP=Object.freeze({
  tide:{label:'RASANTE DAS CONCHAS',seconds:130,gold:53,silver:85,reward:3,minSpeed:16,
    hint:'Desça até o mar e contorne a Ilha das Conchas.',
    checkpoints:[[-35,50,104],[-65,13,191],[-32,10,344],[14,14,480],
      above(8,48),[193,18,458],[176,11,271],[94,38,106]]},
  wind:{label:'SUBIDA DO VÉU AZUL',seconds:155,gold:65,silver:105,reward:3,minSpeed:12,
    hint:'Use as espirais de vento para subir e mergulhe na volta.',
    checkpoints:[[94,40,-53],lift(0,27),[98,65,-211],lift(1,37),
      [-119,78,-383],above(7,70),[57,32,-437],[50,14,-273],[8,43,-101]]},
  grand:{label:'VOLTA DAS NOVE ILHAS',seconds:330,gold:138,silver:215,reward:6,minSpeed:18,
    hint:'Cruze o arquipélago de oeste a leste e volte ao Refúgio.',
    checkpoints:[[-45,55,-101],above(1,64),above(7,72),above(4,61),above(6,72),
      [499,22,38],above(2,62),above(8,62),above(3,62),above(5,65),
      lift(2,34),above(0,63)]}
});
export function cupLock(mode,circuits,best){
  if(!Object.hasOwn(CUP,mode))return '';
  if(circuits<1)return 'Complete o Desafio dos Ventos.';
  if(mode==='grand'&&!(best.tide&&best.wind))return 'Conclua as duas primeiras provas da Copa.';
  return '';
}
export function readCup(saved){
  const best={};
  for(const [id,def] of Object.entries(CUP)){
    const ms=saved?.[id];
    if(Number.isSafeInteger(ms)&&ms>0&&ms<=def.seconds*1000)best[id]=ms;
  }
  return best;
}
export function medal(def,ms){
  return ms<=def.gold*1000?'Ouro':ms<=def.silver*1000?'Prata':'Bronze';
}
export function raceTime(ms){
  return Math.floor(ms/60000)+' min '+((ms%60000)/1000).toFixed(3).replace('.',',')+' s';
}

export const CIRCUITS=Object.freeze({
  ...CUP,
  basic:{label:'DESAFIO DOS VENTOS',seconds:95,reward:1,minSpeed:0,
    checkpoints:[[37,24,-30],[-22,27,-43],[-35,25,29]]},
  advanced:{label:'CIRCUITO DA TEMPESTADE',seconds:80,reward:2,minSpeed:18,
    checkpoints:[[55,30,-51],[98,43,-35],[106,49,52],[12,38,88],[-48,32,29]]},
  coast:{label:'ROTA DOS PENHASCOS',seconds:105,reward:2,minSpeed:10,
    checkpoints:[[78,28,-58],[109,20,-20],[107,32,38],[70,42,81],
      [4,26,109],[-66,20,83],[-104,30,20],[-91,38,-49]]},
  // Fase extra de exploração: conecta as duas ilhas inéditas.
  // As sete balizas criam uma rota de longa distância, com tempo suficiente
  // para procurar as costas e pousar sem ultrapassar a física original.
  frontier:{label:'TRAVESSIA DAS SETE ILHAS',seconds:315,reward:4,minSpeed:14,
    checkpoints:[[90,42,-34],stretchPointOnIsland([215,42,-143],'Atol Esquecido'),
      stretchPointOnIsland([332,38,-105],'Ilha das Cinzas'),stretchPointOnIsland([185,43,52],'Ilha do Farol'),
      stretchPointOnIsland([-28,44,102],'Ilha da Névoa'),stretchPointOnIsland([-183,41,138],'Ilha da Névoa'),
      stretchPointOnIsland([-320,38,95],'Arquipélago dos Cristais')]}
});
