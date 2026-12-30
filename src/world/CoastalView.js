import {NatureView} from './NatureView.js';
import {TerrainOcclusion} from './TerrainOcclusion.js';

// The sea uses one PlaneGeometry rotated onto XZ. Pack complete tiles from
// the original index buffer. Positions, coastal gradients and wave UVs stay
// untouched, so neighboring tiles cannot open seams during a turn.
export class OceanTiles {
  constructor(THREE,water,span=8){
    const geo=water.geometry,src=geo.index.array,p=geo.attributes.position;
    const {widthSegments:w,heightSegments:h}=geo.parameters;
    const packed=new src.constructor(src.length);
    let offset=0;
    this.tiles=[];
    water.updateMatrixWorld(true);
    for(let z=0;z<h;z+=span)for(let x=0;x<w;x+=span){
      const right=Math.min(x+span,w),end=Math.min(z+span,h);
      const first=offset;
      for(let row=z;row<end;row++){
        const start=(row*w+x)*6,count=(right-x)*6;
        packed.set(src.subarray(start,start+count),offset);
        offset+=count;
      }
      const a=z*(w+1)+x,b=end*(w+1)+right;
      // Local Z is wave height. The two swells reach at most 0.204 m.
      const box=new THREE.Box3(new THREE.Vector3(p.getX(a),p.getY(b),-.35),
        new THREE.Vector3(p.getX(b),p.getY(a),.35)).applyMatrix4(water.matrixWorld);
      this.tiles.push({box,indices:packed.subarray(first,offset),active:true});
    }
    this.geometry=geo;
    geo.index.setUsage(THREE.DynamicDrawUsage);
    this.active=this.tiles.length;
    this.total=src.length/3;
  }

  update(frustum){
    let changed=false;
    for(const tile of this.tiles){
      const active=frustum.intersectsBox(tile.box);
      if(active!==tile.active){tile.active=active;changed=true;}
    }
    if(!changed)return;
    const index=this.geometry.index;
    let count=0;
    this.active=0;
    for(const tile of this.tiles)if(tile.active){
      index.array.set(tile.indices,count);
      count+=tile.indices.length;
      this.active++;
    }
    this.geometry.setDrawRange(0,count);
    if(count){
      index.clearUpdateRanges();
      index.addUpdateRange(0,count);
      index.needsUpdate=true;
    }
  }
}

// Project all eight corners onto a plane inside an opaque, axis-aligned
// cabin. Only a box completely beyond the wall and inside its silhouette
// can be rejected. A partially visible roof, flag or arm keeps the group.
function covered(eye,box,wall,a,b){
  const lo=box.min[a]-eye[a],hi=box.max[a]-eye[a];
  const distance=(wall.min[a]+wall.max[a])*.5-eye[a];
  if(!(distance>0&&lo>distance||distance<0&&hi<distance))return false;
  const t0=distance/lo,t1=distance/hi;
  const left=box.min[b]-eye[b],right=box.max[b]-eye[b];
  const low=box.min.y-eye.y,high=box.max.y-eye.y;
  return eye[b]+Math.min(t0*left,t1*left)>wall.min[b]&&
    eye[b]+Math.max(t0*right,t1*right)<wall.max[b]&&
    eye.y+Math.min(t0*low,t1*low)>wall.min.y&&
    eye.y+Math.max(t0*high,t1*high)<wall.max.y;
}
export function behindCabin(eye,box,wall){
  if(eye.x>=wall.min.x&&eye.x<=wall.max.x&&eye.z>=wall.min.z&&eye.z<=wall.max.z)return false;
  return covered(eye,box,wall,'x','z')||covered(eye,box,wall,'z','x');
}

export class CoastalView {
  constructor(THREE,world,villagers){
    this.nature=new NatureView(THREE);
    this.ocean=new OceanTiles(THREE,world.water);
    this.matrix=new THREE.Matrix4();
    this.frustum=new THREE.Frustum();
    this.bounds=new THREE.Box3();
    this.hidden=[];
    this.occluded=0;
    this.valid=false;this.viewRevision=0;
    this.projection=new THREE.Matrix4();this.view=new THREE.Matrix4();
    // The island index includes all three LODs. The minimum over them
    // remains conservative when the coast changes level.
    const {mesh,island}=world.terrainMeshes[0];
    this.ridge=new TerrainOcclusion(mesh.geometry,island.x,island.z,island.r);
    this.walls=world.villageCabins.map(house=>{
      house.updateWorldMatrix(true,false);
      const box=new THREE.Box3(new THREE.Vector3(-2.92,.18,-2.42),new THREE.Vector3(2.92,4.52,2.42));
      return {house,box:box.applyMatrix4(house.matrixWorld)};
    });
    this.lamps=world.villageLamps.map(lamp=>({
      matrix:lamp.matrixWorld,box:new THREE.Box3().setFromObject(lamp).expandByScalar(.12),active:false
    }));
    this.fixed=[];
    for(const object of [...world.refugeProps.children,world.market,world.harbor.quay,
        world.cabinDetail,...world.villageCabins]){
      if(this.fixed.some(t=>t.object===object))continue;
      let casts=false;
      object.traverse(o=>{if(o.castShadow)casts=true;});
      const box=new THREE.Box3().setFromObject(object).expandByScalar(.12);
      this.fixed.push({object,box,casts});
    }
    this.residents=villagers.npcs.map(npc=>({
      npc,parts:npc.body.children.filter(o=>o.isMesh&&!o.castShadow)
    }));
    this.harbor=world.harbor;
  }

  blocked(eye,box){
    if(!this.frustum.intersectsBox(box))return false;
    for(const w of this.walls)if(w.house.visible&&behindCabin(eye,box,w.box))return true;
    return this.ridge.hides(eye,box);
  }

  selectLamps(batch,eye,near,occlusion){
    let changed=false;
    for(const entry of this.lamps){
      let active=near&&this.frustum.intersectsBox(entry.box);
      if(active&&occlusion&&this.blocked(eye,entry.box)){
        active=false;this.occluded++;
      }
      if(active!==entry.active){entry.active=active;changed=true;}
    }
    if(changed){
      let count=0;
      for(const entry of this.lamps)if(entry.active)batch.setMatrixAt(count++,entry.matrix);
      batch.count=count;
      if(count)batch.instanceMatrix.needsUpdate=true;
    }
    batch.visible=batch.count>0;
  }

  hide(object){
    if(!object.visible)return;
    object.visible=false;this.hidden.push(object);
  }

  // Occlusion is visual only. Do not change actor AI, labels, colliders or
  // objectives, and keep shadow casters available to the sun's own frustum.
  begin(camera,world,shadows){
    this.end();
    this.occluded=0;
    const matrix=this.matrix,eye=camera.position;
    const projection=camera.projectionMatrix;
    const view=camera.matrixWorldInverse;
    if(!this.valid||!this.projection.equals(projection)||!this.view.equals(view)){
      this.projection.copy(projection);this.view.copy(view);this.valid=true;
      this.frustum.setFromProjectionMatrix(matrix.multiplyMatrices(projection,view));
      this.viewRevision++;
      this.ocean.update(this.frustum);
    }
    this.nature.begin(world,this.frustum,this.viewRevision);
    if(this.ocean.active===0)this.hide(world.water);
    const occlusion=!world.mountainRegion&&eye.y<=90&&Math.abs(eye.x)<=500&&Math.abs(eye.z)<=560;
    this.selectLamps(world.lampBatch,eye,world.refugeProps.visible&&!world.mountainRegion,occlusion);
    if(!occlusion)return;
    for(const {object,box,casts} of this.fixed){
      if(!object.visible||casts&&shadows||!this.blocked(eye,box))continue;
      this.hide(object);this.occluded++;
    }
    const box=this.bounds;
    for(const {npc,parts} of this.residents){
      if(!npc.root.visible)continue;
      const p=npc.root.position;
      box.min.set(p.x-1.16,p.y-.25,p.z-1.16);box.max.set(p.x+1.16,p.y+4.05,p.z+1.16);
      if(!this.blocked(eye,box))continue;
      this.hide(npc.halo);
      if(npc.body.visible){
        if(shadows){for(const part of parts)this.hide(part);}
        else this.hide(npc.body);
      }
      this.occluded++;
    }
    for(const {root} of this.harbor.boats){
      if(!root.visible)continue;
      const p=root.position;
      box.min.set(p.x-15,p.y-2,p.z-15);box.max.set(p.x+15,p.y+11,p.z+15);
      if(this.blocked(eye,box)){this.hide(root);this.occluded++;}
    }
  }
  end(){
    this.nature.end();
    for(const obj of this.hidden)obj.visible=true;
    this.hidden.length=0;
  }
}
