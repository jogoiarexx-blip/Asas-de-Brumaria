// Indices are stable save slots. Only completed observations survive a portal crossing.
export const FLOCKS=[
  {name:'Aurora',ink:'#69f7ef',x:1000,z:-57,rx:91,rz:66,y:73,rate:.206,phase:Math.PI},
  {name:'Poente',ink:'#ffb959',x:1054,z:65,rx:108,rz:55,y:68,rate:-.193,phase:.75}
];
export const NESTS=[
  {name:'Pinhal',x:951,z:-30},
  {name:'Gelo',x:1084,z:-109},
  {name:'Vale',x:1104,z:51}
];
export const REVEAL_RADIUS=64;
export const CAVE_TRIAL=Object.freeze({gold:55,silver:90,seconds:150,reward:4});
const FOLLOW_TIME=2;
const flags=(items,values)=>items.map((_,i)=>values?.[i]===true);
export function readSurvey(data){
  const ms=data?.trialBest;
  const trialBest=Number.isSafeInteger(ms)&&ms>0&&ms<=CAVE_TRIAL.seconds*1000?ms:0;
  return {trialBest,flocks:flags(FLOCKS,data?.flocks),nests:flags(NESTS,data?.nests),crossed:[0,1,2].map(i=>data?.crossed?.[i]===true)};
}

// Followers travel on offset ellipses a fraction of a second behind the leader.
export function flightPose(route,t,side=0){
  const a=route.phase+route.rate*(t-(side ? .85 : 0));
  const rx=route.rx+side*9,rz=route.rz+side*9;
  const sin=Math.sin(a),cos=Math.cos(a);
  const dx=-rx*sin*route.rate,dz=rz*cos*route.rate;
  const rise=12*Math.cos(2*a)*route.rate;
  return {x:route.x+rx*cos,z:route.z+rz*sin,y:route.y+6*Math.sin(2*a)+side*2,
    yaw:Math.atan2(-dx,-dz),pitch:Math.atan2(rise,Math.hypot(dx,dz)),
    bank:-Math.sign(route.rate)*(.16+.24*cos*cos)};
}

export class MountainSurvey {
  constructor(data){
    Object.assign(this,readSurvey(data));
    this.resetTracking();
  }
  resetTracking(){this.crossing=null;this.tracking=-1;this.seconds=0;this.hint='';}
  snapshot(){return readSurvey(this);}
  finishTrial(ms){
    const record=!this.trialBest||ms<this.trialBest;
    const reward=this.trialBest?0:CAVE_TRIAL.reward;
    if(record)this.trialBest=ms;
    return {record,reward};
  }
  get status(){
    return ('BANDOS '+this.flocks.filter(Boolean).length+'/'+FLOCKS.length+
      ' · NINHOS '+this.nests.filter(Boolean).length+'/'+NESTS.length+
      ' · GRUTAS '+this.crossed.filter(Boolean).length+'/'+this.crossed.length);
  }
  record(key,index,label,quest){
    this[key][index]=true;
    this.resetTracking();
    const total=this[key].filter(Boolean).length;
    const reward=total===this[key].length?2:0;
    return {reward,message:label+' · '+quest+' '+total+'/'+this[key].length+
      (reward?' · +2 pontos de treino!':'')};
  }
  // Keep only a continuous flight from one mouth to the other. A reload
  // or a teleport cannot finish an attempt made in another visit.
  traverse(dragon,passes){
    const {x,y,z}=dragon.group.position;
    if(!dragon.airborne||![x,y,z].every(Number.isFinite)){this.crossing=null;return null;}
    if(this.crossing){
      const run=this.crossing,pass=passes[run.index];
      if(!pass||Math.abs(x-run.x)>12||Math.abs(z-pass.z)>14||
          Math.abs(y-pass.altitude)>12||(x-run.entry)*run.dir< -8){
        this.crossing=null;
      }else{
        run.x=x;
        const remaining=Math.ceil((run.exit-x)*run.dir);
        if(remaining<=0){
          this.crossed[run.index]=true;this.crossing=null;
          const reward=this.crossed.every(Boolean)?3:1;
          return {reward,message:pass.name+' · Travessia completa! +'+reward+' PT'};
        }
        this.hint=pass.name+' · '+remaining+' m até a saída '+(run.dir>0?'leste':'oeste');
        return null;
      }
    }
    for(let i=0;i<passes.length;i++){
      const pass=passes[i];
      if(this.crossed[i]||Math.abs(z-pass.z)>30)continue;
      const dir=x<(pass.west+pass.east)/2?1:-1;
      const entry=dir>0?pass.west:pass.east;
      if(Math.abs(x-entry)>62)continue;
      this.hint=pass.name+' · Alinhe o voo a '+pass.altitude+' m e atravesse';
      if(Math.abs(x-entry)<=6&&Math.abs(z-pass.z)<=14&&Math.abs(y-pass.altitude)<=12){
        this.crossing={index:i,entry,dir,x,exit:dir>0?pass.east:pass.west};
      }
      break;
    }
    return null;
  }
  update(dt,dragon,leaders,nests,passes=[]){
    if(!dragon.riding){this.resetTracking();return null;}
    const p=dragon.group.position;
    this.hint='';
    const crossing=this.traverse(dragon,passes);
    if(crossing||this.crossing){this.tracking=-1;this.seconds=0;return crossing;}
    for(const [i,leader] of leaders.entries()){
      if(this.flocks[i])continue;
      const d=Math.hypot(leader.x-p.x,leader.y-p.y,leader.z-p.z);
      if(d>75)continue;
      const aligned=Math.cos(leader.yaw-dragon.yaw)>.25;
      if(d<=34&&aligned&&dragon.airborne&&dragon.speed>=6){
        if(this.tracking!==i)this.seconds=0;
        this.tracking=i;
        this.seconds+=Number.isFinite(dt)?Math.max(0,Math.min(.1,dt)):0;
        if(this.seconds+1e-8>=FOLLOW_TIME)return this.record('flocks',i,'Bando '+FLOCKS[i].name,'Vigília das Asas');
        this.hint=FLOCKS[i].name+' · Acompanhe '+Math.floor(this.seconds/FOLLOW_TIME*100)+'%';
        return null;
      }
      this.hint=d<=34?'Voe na direção do bando':FLOCKS[i].name+' · '+Math.round(d)+' m · '+(leader.y>p.y+12?'Suba':leader.y<p.y-12?'Desça':'Aproxime-se');
    }
    this.tracking=-1;this.seconds=0;
    for(const [i,nest] of nests.entries()){
      if(this.nests[i])continue;
      const d=Math.hypot(nest.x-p.x,nest.z-p.z);
      if(d>REVEAL_RADIUS)continue;
      if(d<=12&&p.y>=nest.y-2&&p.y<=nest.y+15)
        return this.record('nests',i,'Ninho do '+NESTS[i].name,'Berçários da Bruma');
      this.hint=d<=12?'Desça até os ovos':'Ninho próximo · '+Math.round(d)+' m';
      break;
    }
    return null;
  }
}
