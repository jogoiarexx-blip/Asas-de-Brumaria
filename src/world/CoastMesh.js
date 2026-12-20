import * as THREE from 'three';

// Bake rigid pieces into a single vertex-coloured mesh per landmark.
export function coastMesh(){
  const vertices=[],colors=[],color=new THREE.Color();
  const box=new THREE.BoxGeometry(),post=new THREE.CylinderGeometry(.46,.5,1,8);
  const pose=new THREE.Object3D(),v=new THREE.Vector3();
  function vertex(x,y,z){
    vertices.push(x,y,z);colors.push(color.r,color.g,color.b);
  }
  function face(hex,a,b,c,d){
    color.setHex(hex);
    vertex(...a);vertex(...b);vertex(...c);
    if(d){vertex(...c);vertex(...d);vertex(...a);}
  }
  function piece(hex,x,y,z,w,h,d,pitch=0,roll=0,round=false){
    pose.position.set(x,y,z);pose.scale.set(w,h,d);
    pose.rotation.set(pitch,0,roll);pose.updateMatrix();color.setHex(hex);
    const geo=round?post:box;
    for(let i=0;i<geo.index.count;i++){
      v.fromBufferAttribute(geo.attributes.position,geo.index.getX(i)).applyMatrix4(pose.matrix);
      vertex(v.x,v.y,v.z);
    }
  }
  function finish(name){
    box.dispose();post.dispose();
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geo.computeVertexNormals();
    const mesh=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}));
    mesh.receiveShadow=true;mesh.name=name;return mesh;
  }
  return {piece,face,finish};
}
