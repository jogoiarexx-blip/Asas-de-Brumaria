import * as THREE from 'three';
import {ridge,arch,ridgeFalls} from './Highlands.js';
import {AURORA_EXIT,SHRINES,auroraRoute} from '../systems/AuroraRoute.js';

// Shares the sea and sky with the other regions. The volcanic basin occupies
// its own flight space. No temple geometry is created on the islands.
export class AuroraRegion {
  constructor(scene,world,found){
    this.world=world;this.found=found;this.leaving=false;
    this.root=new THREE.Group();this.root.name='Caldeira da Aurora';
    this.peaks=[];this.obstacles=[];this.crystals=[];
    try{
      const {x,y,z}=AURORA_EXIT;
      this.root.add(arch(x,y,z,0xef9bff));
      this.shrines();
      this.curtain();
      scene.add(this.root);
    }catch(error){this.unload();throw error;}
  }
  async build(frame){
    const sectors=[
      [[1018,1180,43,94],[950,1140,34,66],[876,1068,41,97],[852,985,37,58],[882,885,49,86]],
      [[923,813,37,71],[978,749,45,105],[1060,693,52,74],[1166,697,43,98],[1249,765,38,64]],
      [[1325,841,46,99],[1365,927,48,73],[1354,1022,31,88],[1293,1120,45,92],[1190,1168,38,65]],
      [[1100,954,55,104],[1041,969,24,59],[1155,918,23,70],[1124,1016,19,43]]
    ];
    for(const [i,peaks] of sectors.entries()){
      const {mesh,obstacles}=ridge(peaks,178+i,true);
      this.world.finishRock(mesh.material);
      this.root.add(mesh);this.obstacles.push(...obstacles);this.peaks.push(...peaks);
      await frame();
    }
    this.root.add(ridgeFalls(this.world,[[...sectors[3][0],.32],[...sectors[3][1],-.2],
      [...sectors[0][3],1.55],[...sectors[2][2],-1.2]]));
    this.world.obstacles.push(...this.obstacles);
  }
  heightAt(){return -2;}
  get route(){return auroraRoute(this.found,this.leaving);}
  shrines(){
    const pillar=new THREE.CylinderGeometry(.72,1,1,8);
    const blocks=new THREE.InstancedMesh(pillar,new THREE.MeshLambertMaterial({color:0xffffff}),3*14);
    const dummy=new THREE.Object3D(),color=new THREE.Color();
    let index=0;
    const block=(x,z,r,base,top,ink)=>{
      dummy.position.set(x,(base+top)/2,z);dummy.scale.set(r,top-base,r);dummy.updateMatrix();
      blocks.setMatrixAt(index,dummy.matrix);blocks.setColorAt(index++,color.setHex(ink));
      this.obstacles.push({x,z,bottom:base,top,radius:r,type:'aurora-temple'});
    };
    const gem=new THREE.OctahedronGeometry(1);
    const halo=new THREE.TorusGeometry(9,.32,5,36);
    this.world.finishRock(blocks.material);
    this.root.add(blocks);
    for(const [i,{x,y,z}] of SHRINES.entries()){
      const deck=y-17;
      block(x,z,21,-3,deck-2,0x384767);
      block(x,z,18,deck-2,deck,0xf5c882);
      for(let n=0;n<6;n++){
        const a=n*Math.PI/3,u=x+Math.cos(a)*13,v=z+Math.sin(a)*13;
        block(u,v,1.6,deck,deck+8,0xb3c5df);
        block(u,v,2.1,deck+8,deck+9,0xffc574);
      }
      const glow=new THREE.MeshBasicMaterial({color:this.found[i]?0xffce72:0x5dfff3});
      const crystal=new THREE.Mesh(gem,glow);
      crystal.scale.set(2.7,6,2.7);crystal.position.set(x,y,z);
      const ring=new THREE.Mesh(halo,glow);
      ring.position.set(x,y,z);ring.rotation.x=Math.PI/2;
      this.root.add(crystal,ring);this.crystals.push(crystal);
    }
  }
  curtain(){
    // One translucent strip, vertex motion only. No new lights or textures.
    const geo=new THREE.PlaneGeometry(700,84,64,1);
    const material=new THREE.ShaderMaterial({
      uniforms:{time:{value:0}},transparent:true,depthWrite:false,side:THREE.DoubleSide,
      vertexShader:`varying vec2 st; uniform float time;
        void main(){st=uv;vec3 p=position;
          p.y+=12.*sin(uv.x*17.+time*.4)+7.*sin(uv.x*29.-time*.25);
          p.z+=48.*sin(uv.x*9.);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader:`varying vec2 st; uniform float time;
        void main(){float u=st.x+.025*sin(st.y*2.+time*.35);
          vec3 tint=mix(vec3(.10,1.,.76),vec3(.64,.28,1.),st.y);
          float edge=sin(3.14159*st.x)*sin(3.14159*st.y);
          gl_FragColor=vec4(tint,edge*(.69+.22*sin(u*210.)+.09*sin(u*495.)));
          #include <colorspace_fragment>
        }`
    });
    this.ribbon=new THREE.Mesh(geo,material);this.ribbon.position.set(1100,106,707);
    this.ribbon.frustumCulled=false;this.root.add(this.ribbon);
  }
  update(time,p){
    this.ribbon.material.uniforms.time.value=time;
    p.x=THREE.MathUtils.clamp(p.x,764,1440);p.z=THREE.MathUtils.clamp(p.z,605,1280);
    for(const [i,crystal] of this.crystals.entries()){
      const point=SHRINES[i];
      crystal.rotation.y=time*.9+i;crystal.position.y=point.y+Math.sin(time*2+i)*1.3;
      if(this.found[i]||Math.hypot(p.x-point.x,p.y-point.y,p.z-point.z)>11)continue;
      this.found[i]=true;crystal.material.color.setHex(0xffce72);
      return point;
    }
    return null;
  }
  unload(){
    this.root.removeFromParent();
    const set=new Set(this.obstacles);
    this.world.obstacles=this.world.obstacles.filter(o=>!set.has(o));
    if(this.world.mountainRegion===this)this.world.mountainRegion=null;
    const resources=new Set();
    this.root.traverse(o=>{
      if(o.isInstancedMesh)resources.add(o);
      if(o.geometry)resources.add(o.geometry);
      if(o.material)resources.add(o.material);
    });
    for(const resource of resources)resource.dispose();
    this.root.clear();
  }
}
