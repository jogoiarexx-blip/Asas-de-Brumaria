import * as THREE from 'three';
import {CIRCUITS,readCup,medal,raceTime} from './TrainingConfig.js';
export {CIRCUITS} from './TrainingConfig.js';

// One unlit indexed mesh for both bands. No UVs, normals or material groups.
// Positions, indices and colors are allocated once, independent of course length.
function makeGate(){
  const positions=[],indices=[],colors=[];
  for(const [radius,tube,segments] of [[6.4,.38,9],[7.3,.12,7]]){
    const offset=positions.length/3;
    for(let i=0;i<36;i++){
      const a=i*Math.PI/18;
      for(let j=0;j<segments;j++){
        const b=j*2*Math.PI/segments,r=radius+tube*Math.cos(b);
        positions.push(r*Math.cos(a),r*Math.sin(a),tube*Math.sin(b));
        const u=offset+i*segments,v=offset+((i+1)%36)*segments,k=(j+1)%segments;
        indices.push(u+j,v+j,u+k,v+j,v+k,u+k);
        colors.push(1,1,1);
      }
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));
  mesh.visible=false;
  return mesh;
}
const colors={basic:0xffdc87,advanced:0xff88d5,coast:0x75efaa,frontier:0x84e8ff,
  tide:0xffae60,wind:0x6ef7ff,grand:0xffda60};

export class Training {
  constructor(scene,onUpdate,onSuccess,saved){
    this.onUpdate=onUpdate;this.onSuccess=onSuccess;this.active=false;this.mode='basic';this.progress=0;
    this.seconds=0;this.cooldown=0;this.best=readCup(saved);
    this.gate=makeGate();scene.add(this.gate);
  }
  get definition(){return CIRCUITS[this.mode];}
  get waypoint(){return this.active?this.gate.position:null;}
  refresh(){
    const gate=this.gate;
    gate.visible=this.active;
    if(this.active){
      const points=this.definition.checkpoints;
      const [x,y,z]=points[this.progress];
      const [px,,pz]=points[this.progress-1]??[0,0,0];
      gate.position.set(x,y,z);
      gate.rotation.set(0,Math.atan2(x-px,z-pz),0);
      gate.scale.setScalar(this.size);
    }
    this.onUpdate?.();
  }
  start(mode='basic'){
    if(!Object.hasOwn(CIRCUITS,mode))return {ok:false,reason:'Circuito desconhecido.'};
    if(this.active)return {ok:false,reason:'Circuito já iniciado.'};
    if(this.cooldown>0)return {ok:false,reason:`Aguarde ${Math.ceil(this.cooldown)} s para outro circuito.`};
    this.size=mode==='basic'?5.3/6.4:1;
    const attribute=this.gate.geometry.attributes.color;
    const core=new THREE.Color(colors[mode]),halo=new THREE.Color(0x8bfed7);
    for(let i=0;i<attribute.count;i++){
      const c=i<36*9?core:halo;
      attribute.setXYZ(i,c.r,c.g,c.b);
    }
    attribute.needsUpdate=true;
    this.active=true;this.mode=mode;this.progress=0;this.seconds=CIRCUITS[mode].seconds;this.refresh();return {ok:true};
  }
  cancel(){this.active=false;this.refresh();}
  update(dt,time,dragon){
    this.cooldown=Math.max(0,this.cooldown-dt);
    if(!this.active)return null;
    this.seconds-=dt;
    if(this.seconds<=0){this.seconds=0;this.cancel();return 'Treino encerrado: o tempo terminou.';}
    const ring=this.gate;
    ring.scale.setScalar(this.size*(1+Math.sin(time*3)*.025));
    if(dragon.riding&&(!this.definition.gold||dragon.airborne)&&dragon.group.position.distanceToSquared(ring.position)<(this.mode==='basic'?8.1:9.5)**2){
      if(dragon.speed<this.definition.minSpeed)return `Aumente a velocidade! Precisa de ${this.definition.minSpeed} m/s neste circuito.`;
      this.progress++;
      if(this.progress===this.definition.checkpoints.length){
        const mode=this.mode,reward=this.definition.reward;
        let result='';
        if(this.definition.gold){
          const ms=Math.max(1,Math.round((this.definition.seconds-this.seconds)*1000));
          const record=!this.best[mode]||ms<this.best[mode];
          if(record)this.best[mode]=ms;
          result=medal(this.definition,ms)+' · '+raceTime(ms)+(record?' · Novo recorde!':'');
        }
        this.active=false;this.cooldown=25;this.refresh();this.onSuccess?.(mode,reward);
        if(result)return result+' +'+reward+' pontos.';
        return `${this.definition.label} concluído! +${reward} ponto(s) de treino.`;
      }
      this.refresh();return `Checkpoint ${this.progress} de ${this.definition.checkpoints.length}!`;
    }
    return null;
  }
}
