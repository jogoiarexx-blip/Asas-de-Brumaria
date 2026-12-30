export const AURORA_GATE=Object.freeze({x:-285,y:48,z:-362});
export const AURORA_HOME=Object.freeze({x:-285,y:48,z:-320});
export const AURORA_EXIT=Object.freeze({x:1100,y:48,z:1190});
export const AURORA_START=Object.freeze({x:1100,y:48,z:1138});
export const RIDGES=[
    [[-345,-359,31,83],[-365,-395,26,58],[-325,-418,25,46],[-237,-364,25,73],[-209,-398,27,96],[-192,-349,16,41]],
    [[345,451,39,91],[385,485,32,71],[438,456,24,54],[446,394,30,78],[404,373,16,43]]
  ];
export const SHRINES=[
  {x:944,y:44,z:1000,name:'Jardim de Quartzo'},
  {x:1100,y:79,z:781,name:'Coroa de Gelo'},
  {x:1260,y:53,z:984,name:'Farol do Poente'}
];
export const readAurora=value=>SHRINES.map((_,i)=>value?.[i]===true);
export const atGate=(p,g)=>Math.abs(p.z-g.z)<=6&&Math.hypot(p.x-g.x,p.y-g.y)<=13;
export function auroraRoute(found,leaving){
  const next=found.indexOf(false);
  return leaving||next<0?{point:AURORA_EXIT,label:'RETORNO',ink:'#f6bdff',hint:'Atravesse o portal violeta ao sul para voltar às ilhas.'}:
    {point:SHRINES[next],label:'SANTUÁRIO',ink:'#91ffed',hint:'Voe até o cristal de '+SHRINES[next].name+'.'};
}
