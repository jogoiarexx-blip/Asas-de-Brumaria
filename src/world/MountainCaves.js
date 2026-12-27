import {CaveTrial} from '../systems/CaveTrial.js';

// All three tunnels run east–west. The same cross sections drive the scenery,
// map and flight volumes. No cave data is loaded on the first map.
export const PASSES=[
  {name:'Gruta das Marés',west:868,east:1044,z:-207,altitude:17,accent:0x65ead8,ink:'#65ead8',phase:0},
  {name:'Galeria do Sol',west:1104,east:1256,z:222,altitude:26,accent:0xffb75a,ink:'#ffb75a',phase:2},
  {name:'Abóbada de Ametista',west:1060,east:1284,z:-320,altitude:32,accent:0xd59bff,ink:'#d59bff',phase:4,amethyst:true}
];

export function caveSections(pass){
  const count=(pass.east-pass.west)/8;
  return Array.from({length:count+1},(_,i)=>{
    const t=i/count, wave=Math.sin(t*Math.PI), a=t*2*Math.PI+pass.phase;
    const mouth=Math.max(0,1-Math.min(i,count-i)/3);
    const x=pass.west+i*8, z=pass.z+wave*5*Math.sin(a);
    const span=17+2*Math.cos(2*a)+mouth*5;
    const roof=pass.altitude+19+4*Math.cos(a)+mouth*6;
    const height=roof+12+wave*(21+11*Math.sin(a*3)+4*Math.cos(i*2.6));
    const width=38+wave*(10+6*Math.cos(2*a))+3*Math.sin(i*2.1);
    return {x,z,span,roof,height,width,crest:z+10*Math.sin(a*2)};
  });
}

export function caveVolumes(sections){
  const volumes=[];
  for(let i=1;i<sections.length;i++){
    const a=sections[i-1],b=sections[i],x=(a.x+b.x)/2,halfWidth=(b.x-a.x)/2;
    const slab=(z0,z1,bottom,top)=>{
      const halfDepth=(z1-z0)/2;
      volumes.push({type:'cave',shape:'box',x,z:(z0+z1)/2,halfWidth,halfDepth,
        bottom,top,radius:Math.hypot(halfWidth,halfDepth)});
    };
    const roof=(a.roof+b.roof)/2,peak=(a.height+b.height)/2;
    const left=Math.max(a.z-a.span,b.z-b.span),right=Math.min(a.z+a.span,b.z+b.span);
    const outerLeft=(a.z+b.z-a.width-b.width)/2,outerRight=(a.z+b.z+a.width+b.width)/2;
    slab(outerLeft,left,-4,roof);
    slab(right,outerRight,-4,roof);
    slab(left-1,right+1,Math.min(a.roof,b.roof)-1,roof+1);
    // Narrow steps round the vault and follow the crest above it.
    slab(left-1,left+3,roof-5,roof);
    slab(right-3,right+1,roof-5,roof);
    const ridge=(a.crest+b.crest)/2;
    for(let j=0;j<4;j++){
      const lo=j/4,hi=(j+1)/4,scale=.92*(1-lo);
      slab(ridge+(outerLeft-ridge)*scale,ridge+(outerRight-ridge)*scale,
        roof-.2+lo*(peak-roof),roof+hi*(peak-roof));
    }
  }
  return volumes;
}

export function buildCaves(THREE,region){
  const vertices=[],colors=[],tint=new THREE.Color(0xffffff);
  function tri(a,b,c,hex,k){
    vertices.push(...a,...b,...c);
    tint.setHex(hex);
    for(let i=0;i<3;i++)colors.push(tint.r*k,tint.g*k,tint.b*k);
  }
  function quad(a,b,c,d,color,k=1){
    tri(a,b,c,color,k);tri(c,d,a,color,k*.94);
  }
  const rock=[0x24525a,0x536d73,0x758587,0x586877,0x94a4a5,0xc6dbe1,0xf0f7ff];
  const cave=[0x23626b,0x344c5e,0x45586a,0x56717a,0x415b69,0x475963,0x384d59];
  for(const pass of PASSES){
    const sections=caveSections(pass);
    region.obstacles.push(...caveVolumes(sections));
    for(const side of [-1,1]){
      let last;
      for(const [i,s] of sections.entries()){
        const {x,z,span,roof,height,width,crest}=s;
        const p=(y,d)=>[x,y,z+side*d],h=height-roof;
        const outside=[p(-4,width),p(3,width*.98),p(roof*.44,width*.91),
          p(roof*.53,width*.96),p(roof,width*.86),p(roof+h*.44,width*.54),
          [x,roof+h*.74,crest*.6+z*.4+side*width*.23],[x,height,crest]];
        const inside=[p(-4,span),p(2,span),p(roof*.43,span+1.5),
          p(roof*.57,span),p(roof-7,span),p(roof-3,span-3),
          p(roof,span*.55),p(roof+1,0)];
        if(last){
          const light=.58+.42*Math.pow(Math.abs(2*i/sections.length-1),2);
          for(let j=0;j<7;j++){
            const stone=j===6&&height<76?0x889a89:rock[j];
            quad(last.outside[j],outside[j],outside[j+1],last.outside[j+1],stone,.88+.12*Math.sin(i+j));
            quad(last.inside[j],inside[j],inside[j+1],last.inside[j+1],cave[j],light);
          }
        }
        // Close only the stone rim at each mouth. The centre stays open.
        if(i===0||i===sections.length-1){
          for(let j=0;j<7;j++)quad(outside[j],outside[j+1],inside[j+1],inside[j],rock[Math.min(j,4)]);
        }
        if(i%3===0||i===sections.length-1){
          const y=pass.altitude,base=z+side*(span+1.7);
          const u=[x-1.4,y,base],v=[x+1.4,y,base],tip=p(y,span-1.4);
          tri(u,tip,[x,y+3.5,base],pass.accent,1.65);
          tri(v,tip,[x,y+3.5,base],pass.accent,1.25);
          tri(u,tip,[x,y-2.4,base],pass.accent,1);
          tri(v,tip,[x,y-2.4,base],pass.accent,.8);
        }
        // Amethyst fans in the ceiling and at both entrances. Their facets
        // join the existing rock batch and stay clear of the flight corridor.
        if(pass.amethyst&&(i%4===0||i===sections.length-1)){
          const mouth=i===0||i===sections.length-1;
          for(const offset of [-1,0,1]){
            const u=x+offset*2.2,d=side*(span-2+Math.abs(offset)*1.5);
            const y=mouth?roof+6:roof;
            const tip=[u+side,y-(mouth?11:7)+Math.abs(offset)*3,z+d];
            const base=[[u-2,y,z+d],[u,y,z+d-2],[u+2,y,z+d],[u,y,z+d+2]];
            for(let f=0;f<4;f++)tri(tip,base[f],base[(f+1)%4],f%2?0x9153ee:0xe7c6ff,1.1+f*.28);
          }
        }
        last={outside,inside};
      }
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  const mesh=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}));
  region.world.finishRock?.(mesh.material);
  mesh.name='GALERIAS_DA_SOMBRA';
  region.root.add(mesh);
  region.passes=PASSES;
  region.trial=new CaveTrial(PASSES,region.entryBeacon);
}
