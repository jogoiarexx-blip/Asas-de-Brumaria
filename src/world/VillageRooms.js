import * as THREE from 'three';
import {coastMesh} from './CoastMesh.js';

// One room is created on the first visit to each house. The outdoor simulation
// stays at the door while the walker uses a separate floor and obstacle list.
export const ROOMS=[
  {name:'Casa das Cartas',color:0x227780,kind:'maps',tip:'No Véu Azul, procure o cristal azul atrás da queda mais alta.'},
  {name:'Casa da Pesca',color:0xab4f30,kind:'fish',tip:'As duas lanchas partem das pontas do cais a sudeste da vila.'},
  {name:'Oficina das Velas',color:0x5067a4,kind:'sails',tip:'A Gaivota faz curvas fechadas. A Faísca é a mais rápida.'},
  {name:'Casa do Âmbar',color:0xa7792e,kind:'amber',tip:'Vá ao sul e cruze a cortina de água da Ilha das Conchas.'}
];
export function buildRoom(spec){
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(46,1,.1,70);
  scene.background=new THREE.Color(0x172b35);
  const {piece,face,finish}=coastMesh(),obstacleGrid=[];
  const oak=0x995e3e,wood=0x542e24,brass=0xf2b451,sand=0xf8dfa6;
  function solid(x,z,w,d,h){
    obstacleGrid.push({x,z,shape:'box',halfWidth:w/2,halfDepth:d/2,
      radius:Math.hypot(w,d)/2,bottom:0,top:h});
  }
  for(let i=0;i<16;i++)piece(i%3?0xb37a50:0xa06c44,0,-.11,i*.55-4.125,11,.22,.54);
  piece(wood,0,-.31,0,11.3,.38,9.1);
  for(let j=0;j<11;j++){
    const c=j%2?0x976447:0x895737;
    piece(c,0,.22+j*.45,-4.33,11,.44,.23);
    for(const s of [-1,1])piece(c,5.38*s,.22+j*.45,0,.23,.44,8.7);
  }
  for(const x of [-5.17,-2.6,2.6,5.17])piece(wood,x,2.47,-4.08,.34,5,.36);
  piece(wood,0,4.92,-4.1,11.4,.29,.47);
  piece(0x88ced3,0,2.95,-4.14,3.94,2.46,.15);
  for(const x of [-2,0,2])piece(wood,x,2.95,-4,.16,2.75,.18);
  for(const y of [1.65,2.95,4.25])piece(wood,0,y,-4,4.22,.15,.2);
  for(const s of [-1,1]){
    piece(spec.color,s*1.76,3,-3.79,.55,2.84,.24,0,s*.1);
    piece(brass,s*1.76,2.84,-3.62,.58,.12,.1);
    piece(wood,s*5.17,2.43,4.24,.34,4.91,.37);
  }
  // Woven runner, bookcase, workbench and chest.
  piece(spec.color,0,.025,.8,4.8,.045,5.16);
  for(const side of [-1,1]){
    piece(brass,side*2.15,.055,.8,.09,.025,4.85);
    for(let j=0;j<3;j++)piece(sand,0,.055,.8+side*(1.72+.24*j),4.71,.025,.07);
  }
  for(let j=0;j<4;j++){
    piece(wood,-3.82,.38+j*.97,-3.46,2.45,.16,1.12);
    for(let i=0;i<8;i++){
      const h=.51+.23*Math.cos(i*j+2);
      piece([spec.color,0x654533,0xad4836,0xc4965a][(i+j)%4],-4.74+i*.26,.46+j*.97+h/2,-3.35,.22,h,.63);
    }
  }
  for(const x of [-5,-2.62])piece(wood,x,1.87,-3.45,.18,3.74,1.15);
  solid(-3.82,-3.46,2.56,1.2,3.8);
  for(const x of [-1.6,1.6])for(const z of [-3.51,-2.38])piece(wood,x,.61,z,.23,1.22,.23);
  piece(oak,0,1.27,-2.96,3.85,.21,1.77);solid(0,-2.96,3.85,1.77,1.4);
  piece(wood,3.84,.56,2.39,2.24,1.12,1.37);
  piece(oak,3.84,1.18,2.39,2.36,.22,1.43);
  for(const x of [3.18,4.5])piece(brass,x,.69,2.39,.13,1.35,1.46);
  solid(3.84,2.39,2.4,1.46,1.36);
  // The four trades share the same footprint but have distinct silhouettes.
  if(spec.kind==='maps'){
    piece(sand,0,1.4,-3,2.9,.045,1.23);
    for(let i=0;i<8;i++)piece(spec.color,1.12*Math.sin(i*4),1.43,-3+.45*Math.cos(i),.24,.02,.28,0,0,true);
    piece(wood,3.87,1.32,-3,.31,2.64,.31);
    piece(0x508c98,3.87,2.72,-3,1.76,1.52,1.76,0,.24,true);
  }else if(spec.kind==='sails'){
    piece(wood,0,1.64,-3,2.83,.47,.77);
    piece(wood,0,2.58,-3,.1,2.2,.1);
    face(sand,[0,3.66,-3],[0,2,-3],[-1.27,2,-3]);
    face(spec.color,[.15,3.46,-3],[.15,2,-3],[1.18,2,-3]);
    for(let i=0;i<3;i++)piece(i===1?spec.color:sand,3.37+i*.53,1.38,-3,.53,2.76,.53,0,0,true);
  }else if(spec.kind==='fish'){
    for(let i=0;i<4;i++){
      piece(0x78b3bb,-1.11+i*.72,1.49,-3,.41,.21,1.05);
      piece(0x3d5e68,-1.11+i*.72,1.51,-2.53,.58,.14,.14);
    }
    for(let i=0;i<3;i++)piece(oak,3.33+i*.55,1.84,-3,.071,3.91,.071,0,.18,true);
  }else{
    for(let i=0;i<5;i++)piece(i%2?brass:0xff762b,-1.21+i*.62,1.9,-3,.46,1.08+.56*Math.sin(i),.54,0,.15,true);
    piece(0x505367,3.84,1.1,-3,2.12,2.2,1.53);
    piece(0xff9d2e,3.84,.83,-2.19,1.44,1.18,.17);
    piece(0x413f46,3.84,3.49,-3,1.07,2.62,1);
  }
  solid(3.84,-3,2.32,1.92,3.5);
  const key=new THREE.DirectionalLight(0xffe2b0,2.1);key.position.set(2,6,4);
  scene.add(finish(spec.name),new THREE.HemisphereLight(0xffeed6,0xb2998d,1.63),key);
  const floor={obstacleGrid,walkable:(x,z)=>Math.abs(x)<4.62&&Math.abs(z)<3.78,groundHeightAt:()=>0};
  return {scene,camera,spec,floor,render(renderer,aspect){
    const scale=Math.max(1,1.28/aspect);
    camera.aspect=aspect;camera.position.set(0,9*scale,11.6*scale);
    camera.lookAt(0,1,0);camera.updateProjectionMatrix();renderer.render(scene,camera);
  }};
}
