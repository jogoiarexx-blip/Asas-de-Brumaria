import * as THREE from 'three';

// The same tapered cylinder covers both sleeves and trousers. Keep the
// individual shoulder/hip pivots, but submit all four limbs in one draw.
const geometry=new THREE.CylinderGeometry(.78,1,1,7);
const material=new THREE.MeshLambertMaterial();
const trousers=new THREE.Color(0x344c50);
const up=new THREE.Vector3(0,1,0);
function limb(x,y,end,radius,swing){
  const shape=new THREE.Object3D();
  shape.position.copy(end).multiplyScalar(.5);
  shape.scale.set(radius,end.length(),radius);
  shape.quaternion.setFromUnitVectors(up,end.normalize());
  shape.updateMatrix();
  return {x,y,swing,local:shape.matrix};
}
const parts=[];
for(const side of [-1,1]){
  parts.push(limb(side*.25,.95,new THREE.Vector3(0,-.8,0),.19,side));
  parts.push(limb(side*.56,2.13,new THREE.Vector3(side*.11,-.95,.17),.16,-side*.65));
}
export class VillageLimbs extends THREE.InstancedMesh {
  constructor(coat=new THREE.Color()){
    super(geometry,material,parts.length);
    this.castShadow=true;
    this.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.pivot=new THREE.Matrix4();
    for(let i=0;i<parts.length;i++)this.setColorAt(i,i%2?coat:trousers);
    // Cover the entire stride without recomputing bounds at each step.
    this.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,1.2,0),1.7);
    this.pose(0);
  }
  pose(stride){
    if(this.stride===stride)return;
    this.stride=stride;
    for(let i=0;i<parts.length;i++){
      const {x,y,swing,local}=parts[i];
      this.pivot.makeRotationX(stride*swing).setPosition(x,y,0).multiply(local);
      this.setMatrixAt(i,this.pivot);
    }
    this.instanceMatrix.needsUpdate=true;
  }
}
