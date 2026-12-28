import {TerrainOcclusion} from './TerrainOcclusion.js';
import {MountainRoutes} from '../systems/MountainRoutes.js';
import * as THREE from 'three';
import {FLOCKS,NESTS,flightPose,REVEAL_RADIUS} from '../systems/MountainSurvey.js';
import {forestLayout} from './MountainForest.js';

// Bake the facets of each reusable model into one colored geometry.
function model(build){
  const vertices=[],colors=[],tone=new THREE.Color();
  const triangle=(color,a,b,c)=>{
    tone.set(color);
    for(const point of [a,b,c]){
      vertices.push(...point);
      colors.push(tone.r,tone.g,tone.b);
    }
  };
  function band(a,b,color){
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length;
      triangle(color,a[i],b[i],a[j]);triangle(color,b[i],b[j],a[j]);
    }
  }
  build(triangle,band);
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  return geometry;
}
function ring(n,r,y,offset=0,noise=0){
  return Array.from({length:n},(_,i)=>{
    const a=i*Math.PI*2/n+offset,k=r*(1+noise*Math.sin(i*13.7+offset));
    return [k*Math.cos(a),y+noise*Math.sin(3*a),k*Math.sin(a)];
  });
}
function forest(region,material){
  const trees=forestLayout((x,z)=>region.heightAt(x,z),region.obstacles.filter(o=>o.type==='mountain-rock'));
  const geometry=model((tri,band)=>{
    band(ring(5,.3,-.9),ring(5,.18,3.2),0x78503a);
    for(const [r,y,h,tint] of [[2.05,1.34,4.12,0x226154],[1.66,2.5,5,0x36805e],[1.18,3.75,5.95,0x68a36b]]){
      const edge=ring(8,r,y,y,.22);
      // Stagger boughs, tucking every second facet inward.
      edge.forEach((v,i)=>{if(i%2){v[0]*=.76;v[1]+=.32;v[2]*=.76;}});
      for(let i=0;i<8;i++)tri(tint,edge[i],[.1,h,0],edge[(i+1)%8]);
    }
  });
  const mesh=new THREE.InstancedMesh(geometry,material,trees.length);
  mesh.name='Pinhal da Sombra';mesh.receiveShadow=true;
  const transform=new THREE.Object3D(),color=new THREE.Color(),light=new THREE.Color(0xffedac);
  // Contiguous spans let us pack visible sectors into ONE instance draw.
  const key=t=>Math.floor(t.x/36)*100+Math.floor(t.z/36);
  trees.sort((a,b)=>key(a)-key(b));
  const sectors=[],box=new THREE.Box3();
  geometry.computeBoundingBox();
  trees.forEach(({x,y,z,size,angle,tint},i)=>{
    transform.position.set(x,y,z);transform.rotation.y=angle;transform.scale.setScalar(size);
    transform.updateMatrix();mesh.setMatrixAt(i,transform.matrix);
    mesh.setColorAt(i,color.setHex(0x9bbee0).lerp(light,tint*(1-y*.01)));
    const id=key(trees[i]);
    if(sectors.at(-1)?.id!==id)sectors.push({id,first:i,end:i,box:new THREE.Box3(),visible:true});
    const sector=sectors.at(-1);
    sector.end=i+1;
    sector.box.union(box.copy(geometry.boundingBox).applyMatrix4(transform.matrix));
    region.obstacles.push({type:'tree',x,z,radius:.82*size,bottom:y,top:y+4.85*size});
  });
  region.root.add(mesh);
  mesh.computeBoundingSphere();
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
  for(const sector of sectors){
    sector.matrices=mesh.instanceMatrix.array.slice(sector.first*16,sector.end*16);
    sector.colors=mesh.instanceColor.array.slice(sector.first*3,sector.end*3);
  }
  return {mesh,sectors,total:trees.length};
}
function dragonBody(){
  return model((tri,band)=>{
    // Elliptical cross-sections from snout to tail tip, with a pale head.
    let prev;
    for(const [z,y,w,h] of [[-3.9,.44,.08,.06],[-3.65,.52,.44,.27],[-3,.6,.6,.51],
      [-2.5,.51,.43,.42],[-1.95,.23,.39,.4],[-.85,0,.83,.78],[.38,0,.93,.68],
      [1.45,.08,.51,.42],[2.6,.18,.27,.22],[4.7,-.35,.03,.03]]){
      const section=Array.from({length:8},(_,i)=>[w*Math.sin(i*Math.PI/4),y+h*Math.cos(i*Math.PI/4),z]);
      if(prev)band(prev,section,z<-1.95?0xa8ece5:0x78b3c4);
      prev=section;
    }
    for(const s of [-1,1]){
      tri(0xffedbd,[s*.24,.88,-3.24],[s*.82,1.46,-1.99],[s*.53,.7,-2.65]);
      tri(0x163245,[s*.5,.61,-3.43],[s*.62,.76,-2.95],[s*.62,.55,-2.95]);
      tri(0xe3f5c0,[0,.02,3.25],[s*1.15,-.31,4.8],[0,-.35,4.47]);
      tri(0x487991,[s*.5,.06,.47],[s*.88,-.38,2.16],[s*.29,-.38,1.41]);
    }
    for(let i=0;i<6;i++){
      const z=-1.1+i*.55,y=.68-Math.max(0,z)*.22;
      tri(0xffdf95,[0,y-.2,z],[0,y+.5,z+.5],[0,y-.25,z+.71]);
    }
  });
}
function wing(){
  return model(tri=>{
    const shoulder=[0,0,-.64],elbow=[2.7,.48,-1.03],tip=[6.2,.08,-.05];
    tri(0xffebb1,shoulder,elbow,[2.8,.46,-1.21]);
    tri(0xffebb1,[2.8,.46,-1.21],elbow,tip);
    const edge=[tip,[4.52,-.13,.62],[4.15,0,1.61],[3.37,-.16,1.16],[2.41,-.02,2.1],[1.61,-.12,1.46],[0,0,1.35],shoulder];
    for(let i=1;i<edge.length;i++)tri(i%2?0xb7f2ef:0x86cbd8,elbow,edge[i-1],edge[i]);
  });
}
function nursery(){
  return model((tri,band)=>{
    // Rock plinth reaches into the slope. Interwoven rims surround the clutch.
    band(ring(12,3.1,-3,0,.09),ring(12,3.6,.82,.14,.07),0x475c59);
    band(ring(12,3.6,.82,.14,.07),ring(12,.01,1.06),0x92714c);
    for(let i=0;i<4;i++){
      const y=.79+i*.2;
      band(ring(15,3+i*.16,y,i,.11),ring(15,3.22+i*.15,y+.25,i+.41,.12),i%2?0xac804c:0x70452c);
    }
    band(ring(15,3.67,1.6),ring(15,2.58,1.23),0xd4a46a);
    for(let i=0;i<3;i++){
      const a=2.094*i;
      let last;
      for(const [r,y] of [[.2,.85],[.84,1.39],[.85,1.92],[.57,2.64],[.02,2.99]]){
        const section=ring(9,r,y).map(([x,h,z])=>[x+1.13*Math.cos(a),h,z+1.13*Math.sin(a)]);
        if(last)band(last,section,y===1.92?0xffd686:0x83e7d7);
        last=section;
      }
    }
  });
}

export class MountainWildlife {
  constructor(region,survey){
    this.survey=survey;
    this.routes=new MountainRoutes();
    const material=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,flatShading:true});
    this.forest=forest(region,material);
    this.trees=this.forest.mesh;
    this.ridge=new TerrainOcclusion(region.landscape.geometry,1042,3,176);
    this.frustum=new THREE.Frustum();
    this.view=new THREE.Matrix4();
    this.region=region;
    this.occluded=0;
    // Keep combat visibility and hitboxes independent from camera visibility.
    this.ships=region.boats.map(boat=>{
      const parent=new THREE.Group();
      region.root.add(parent);parent.add(boat);
      return {parent,box:new THREE.Box3().setFromObject(boat).expandByScalar(3)};
    });
    const nest=nursery(),halo=new THREE.TorusGeometry(3.9,.105,5,28);
    const gold=new THREE.MeshBasicMaterial({color:0xffd78a});
    this.nests=NESTS.map(({x,z,name})=>{
      const y=region.heightAt(x,z),base=new THREE.Mesh(nest,material);
      base.position.set(x,y,z);base.name='Ninho do '+name;
      const signal=new THREE.Mesh(halo,gold);
      signal.rotation.x=Math.PI/2;base.add(signal);region.root.add(base);
      return {x,z,y,signal,base,box:new THREE.Box3().setFromObject(base).expandByScalar(1)};
    });
    const body=dragonBody(),membrane=wing();
    // Positive instance scales on both sides. Mirror the left membrane once.
    const left=membrane.clone().scale(-1,1,1),indices=[];
    for(let i=0;i<left.attributes.position.count;i+=3)indices.push(i,i+2,i+1);
    left.setIndex(indices);
    this.leaders=[];
    // Independent bounds let the renderer cull a whole distant flock.
    this.batches=FLOCKS.map(route=>[body,left,membrane].map(geometry=>{
      const batch=new THREE.InstancedMesh(geometry,material,3);
      const tint=new THREE.Color(route.ink);
      for(let n=0;n<batch.count;n++)batch.setColorAt(n,tint);
      batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      region.root.add(batch);
      return batch;
    }));
    this.groups=FLOCKS.map(()=>{
      return [0,-1,1].map((side,index)=>{
        const mesh=new THREE.Object3D();
        mesh.scale.setScalar(side ? .77 : 1.08);
        const wings=[-1,1].map(s=>{
          const w=new THREE.Object3D();
          w.position.set(.6*s,.21,-.12);mesh.add(w);
          return w;
        });
        return {mesh,wings,side,index};
      });
    });
    this.update(0,null);
  }
  updateVisibility(camera){
    camera.updateMatrixWorld();
    this.frustum.setFromProjectionMatrix(this.view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    const eye=camera.position;
    this.occluded=0;
    for(let i=0;i<this.ships.length;i++){
      const {parent,box}=this.ships[i];
      const hiding=this.region.boats[i].visible&&this.region.boatDebrisAges[i]===null&&
        this.frustum.intersectsBox(box)&&this.ridge.hides(eye,box);
      parent.visible=!hiding;
      if(hiding)this.occluded++;
    }
    for(const nest of this.nests){
      const hiding=this.frustum.intersectsBox(nest.box)&&this.ridge.hides(eye,nest.box);
      nest.base.visible=!hiding;
      if(hiding)this.occluded++;
    }
    const {mesh,sectors}=this.forest;
    let changed=false;
    for(const sector of sectors){
      const inside=this.frustum.intersectsBox(sector.box);
      const hiding=inside&&this.ridge.hides(eye,sector.box);
      if(hiding)this.occluded++;
      const show=inside&&!hiding;
      if(show!==sector.visible){sector.visible=show;changed=true;}
    }
    if(!changed)return;
    let count=0;
    for(const sector of sectors){
      if(!sector.visible)continue;
      mesh.instanceMatrix.array.set(sector.matrices,count*16);
      mesh.instanceColor.array.set(sector.colors,count*3);
      count+=sector.end-sector.first;
    }
    mesh.count=count;mesh.visible=count>0;
    if(count){
      mesh.instanceMatrix.needsUpdate=true;
      mesh.instanceColor.needsUpdate=true;
    }
  }
  update(time,position){
    this.groups.forEach((group,i)=>{
      const batches=this.batches[i];
      for(const {mesh,wings,side,index} of group){
        const pose=flightPose(FLOCKS[i],time,side);
        if(!side)this.leaders[i]=pose;
        const beat=time*4.8+side*1.7+i;
        const lift=.15+.51*Math.sin(beat)*Math.max(0,Math.min(1,1.1+Math.sin(time*.8+i)*1.5));
        mesh.position.set(pose.x,pose.y-.19*Math.sin(beat),pose.z);
        mesh.rotation.set(pose.pitch,pose.yaw,pose.bank,'YXZ');
        wings[0].rotation.z=-lift;wings[1].rotation.z=lift;
        mesh.updateMatrixWorld(true);
        batches[0].setMatrixAt(index,mesh.matrixWorld);
        batches[1].setMatrixAt(index,wings[0].matrixWorld);
        batches[2].setMatrixAt(index,wings[1].matrixWorld);
      }
      for(const batch of batches){
        batch.instanceMatrix.needsUpdate=true;
        batch.computeBoundingSphere();
      }
    });
    this.nests.forEach(({signal,x,z},i)=>{
      signal.visible=!!position&&!this.survey.nests[i]&&Math.hypot(position.x-x,position.z-z)<=REVEAL_RADIUS;
      signal.position.y=2.2+.35*Math.sin(time*2+i);
    });
  }
}
