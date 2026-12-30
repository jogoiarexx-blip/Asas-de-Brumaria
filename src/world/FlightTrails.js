import * as THREE from 'three';
import {commitInstances as commit} from '../systems/instanceBatch.js';
import {THERMALS} from '../entities/FlightFlow.js';
import {seededRandom} from '../utils/math.js';

// A tapered, curved streak. Rotating and lifting copies traces a rising spiral.
function windRibbon(){
  const vertices=[],indices=[];
  for(let i=0;i<=18;i++){
    const t=i/18,a=1.62*t,width=.028*Math.sin(Math.PI*t);
    for(const side of [-1,1])vertices.push(Math.cos(a),t+side*width,Math.sin(a));
    const k=2*i;
    if(i)indices.push(k-2,k-1,k,k-1,k+1,k);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.setIndex(indices);
  return geometry;
}
function batch(scene,name,geometry,color,opacity,capacity){
  const material=new THREE.MeshBasicMaterial({color,opacity,transparent:true,depthWrite:false,side:THREE.DoubleSide});
  material.forceSinglePass=true;
  const mesh=new THREE.InstancedMesh(geometry,material,capacity);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.name=name;mesh.frustumCulled=false;mesh.visible=false;mesh.count=0;
  scene.add(mesh);
  return mesh;
}

// World-space droplets follow ballistic arcs. Foam stays behind on the ocean
// even when the camera turns. All slots and both draw batches are reused.
export class FlightTrails {
  constructor(scene){
    this.wind=batch(scene,'Correntes ascendentes',windRibbon(),0x96f4ff,.55,THERMALS.length*14);
    this.spray=batch(scene,'Rastro das asas',new THREE.IcosahedronGeometry(1,0),0xd5faff,.76,192);
    this.slots=Array.from({length:this.spray.instanceMatrix.count},()=>({life:0}));
    this.next=0;this.clock=0;this.remaining=0;
    this.random=seededRandom(792);this.transform=new THREE.Object3D();
    this.point=new THREE.Vector3();
    this.bounds=new THREE.Sphere();
    this.origin=new THREE.Vector3();
    this.ready=false;
  }
  clear(){
    this.ready=false;this.hasSpray=false;this.clock=this.remaining=this.next=0;
    for(const slot of this.slots)slot.life=0;
    commit(this.spray,0);commit(this.wind,0);
  }
  columns(time,position,economy,frustum){
    const obj=this.transform;
    let used=0;
    for(const {x,z,top,r} of THERMALS){
      if((position.x>650)!==(x>650))continue;
      const distance=Math.hypot(x-position.x,z-position.z);
      if(distance>370)continue;
      // Enclose the entire spiral, including the ribbon above its origin.
      const bounds=this.bounds;
      bounds.center.set(x,top/2,z);
      bounds.radius=Math.hypot(r,top/2+1);
      if(frustum&&!frustum.intersectsSphere(bounds))continue;
      const fade=Math.min(1,(370-distance)/80);
      const count=economy?8:14;
      for(let i=0;i<count;i++){
        const t=(i/count+time*.135)%1;
        const radius=r*(.36+.13*(i%4)+.09*t);
        const size=Math.min(1,t*9,(1-t)*8)*fade;
        obj.position.set(x,1+t*(top-12),z);
        obj.rotation.set(0,i*2.4-time*1.12,0);
        obj.scale.set(radius,11*size,radius);
        obj.updateMatrix();this.wind.setMatrixAt(used++,obj.matrix);
      }
    }
    commit(this.wind,used);
  }
  emit(dragon,economy){
    const model=dragon.externalDragonModel;
    const cos=Math.cos(dragon.yaw),sin=Math.sin(dragon.yaw);
    for(const {side,tip} of dragon.wings){
      const p=this.point;
      if(model){
        // Imported models have different skeletons. Project their measured
        // half-span through the banked visual root instead of hidden rig bones.
        dragon.visual.localToWorld(p.set(side*model.visualWingspan*.48,0,.16));
      }else tip.localToWorld(p.set(side*1.21,-.04,-.51));
      if(dragon.world.groundHeightAt(p.x,p.z,.4)>=-.9)continue;
      const power=dragon.skim*THREE.MathUtils.clamp(1-(p.y-2.7)*.17,.12,1.3);
      if(power<.05)continue;
      for(let i=0;i<(economy?2:4);i++){
        const q=this.slots[this.next];
        this.next=(this.next+1)%this.slots.length;
        const out=side*(1.1+this.random()*4.6)*power;
        q.x=p.x;q.z=p.z;q.vx=out*cos;q.vz=-out*sin;
        q.foam=i===0;q.yaw=dragon.yaw-side*.11;
        q.age=0;q.life=q.foam ? .76 : .32+this.random()*.28;
        q.vy=(4+this.random()*5)*power;
        q.width=(.07+.09*this.random())*Math.sqrt(power);
        q.length=dragon.speed*(economy ? .034 : .019);
        this.remaining=Math.max(this.remaining,q.life);
      }
    }
  }
  update(dt,time,dragon,tier){
    const economy=tier==='economy';
    this.ready=true;this.time=time;this.economy=economy;
    this.origin.copy(dragon.group.position);
    if(dragon.riding&&dragon.airborne&&dragon.skim>0){
      this.clock-=dt;
      if(this.clock<=0){
        this.emit(dragon,economy);
        this.clock=Math.max(0,this.clock+(economy?1/17:1/30));
      }
    }else this.clock=0;
    this.hasSpray=this.remaining>0;
    if(!this.hasSpray)return;
    this.remaining-=dt;
    for(const q of this.slots){
      if(q.life<=0)continue;
      q.sampleAge=q.age;
      q.age+=dt;
      if(q.sampleAge>=q.life)q.life=0;
    }
  }
  // A photo-mode camera can move while simulation time is frozen.
  prepare(frustum){
    if(!this.ready)return;
    this.columns(this.time,this.origin,this.economy,frustum);
    if(!this.hasSpray){commit(this.spray,0);return;}
    const obj=this.transform;
    let used=0;
    for(const q of this.slots){
      if(q.life<=0)continue;
      const t=q.sampleAge,fade=1-t/q.life;
      const y=q.foam?-.71:-.74+t*(q.vy-11*t);
      if(y<-.89)continue;
      obj.position.set(q.x+q.vx*t,y,q.z+q.vz*t);
      obj.rotation.set(0,q.yaw,0);
      const w=q.width*fade;
      if(q.foam)obj.scale.set(w*(2+5*t),.08*fade,q.length*fade);
      else obj.scale.set(w,w*1.35,w);
      this.bounds.center.copy(obj.position);
      this.bounds.radius=Math.max(obj.scale.x,obj.scale.y,obj.scale.z);
      if(frustum&&!frustum.intersectsSphere(this.bounds))continue;
      obj.updateMatrix();this.spray.setMatrixAt(used++,obj.matrix);
    }
    commit(this.spray,used);
  }
}
