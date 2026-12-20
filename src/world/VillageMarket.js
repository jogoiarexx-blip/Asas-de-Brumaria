import * as THREE from 'three';

// Bake stalls, their wares, and the stone path into one static vertex-colour batch.
export function buildMarket(world){
  const positions=[],colors=[],tint=new THREE.Color(),pose=new THREE.Object3D();
  const box=new THREE.BoxGeometry(),fruit=new THREE.IcosahedronGeometry(1,0);
  const paver=new THREE.CylinderGeometry(1,.93,1,7);
  const v=new THREE.Vector3();
  function piece(geo,hex,x,y,z,w,h,d,yaw=0,pitch=0){
    pose.position.set(x,y,z);
    pose.rotation.set(pitch,yaw,0,'YXZ');
    pose.scale.set(w,h,d);pose.updateMatrix();
    tint.setHex(hex);
    const verts=geo.attributes.position;
    for(let i=0;i<(geo.index?.count??verts.count);i++){
      v.fromBufferAttribute(verts,geo.index?geo.index.getX(i):i).applyMatrix4(pose.matrix);
      positions.push(v.x,v.y,v.z);colors.push(tint.r,tint.g,tint.b);
    }
  }
  const timber=0x673e2c,oak=0xb5834f,linen=0xffe1a5;
  const stalls=[[-12,9,Math.PI/2,0x168c88,0xf3ab44],[-12,17,Math.PI/2,0xc04f37,0x97ba52],
    [-4,22,Math.PI,0x485e9a,0xac506c]];
  for(const [x,z,yaw,fabric,goods] of stalls){
    const y=world.heightAt(x,z),sin=Math.sin(yaw),cos=Math.cos(yaw);
    const add=(g,c,u,h,w,a,b,d,pitch=0)=>piece(g,c,x+u*cos+w*sin,y+h,z-u*sin+w*cos,a,b,d,yaw,pitch);
    for(const side of [-1,1]){
      for(const back of [-1,1])add(box,timber,2.1*side,1.28,back,.17,4.5,.17);
      add(box,oak,2.1*side,3.44,0,.21,.2,2.55);
    }
    add(box,timber,0,.3,0,4.5,1.7,2.15);
    for(let j=0;j<4;j++)add(box,oak,0,.28+j*.23,1.1,4.35,.18,.09);
    add(box,oak,0,1.22,0,4.7,.18,2.42);
    for(let i=-4;i<=4;i++){
      const c=i%2?linen:fabric;
      for(const s of [-1,1])add(box,c,i*.55,3.68,s*.75,.55,.1,1.65,s*.41);
      add(box,c,i*.55,3.15,1.46,.54,.42,.085);
    }
    for(let i=-1;i<=1;i++){
      add(box,timber,i*1.38,1.44,.24,1.25,.27,1.24);
      for(let j=0;j<6;j++)add(fruit,i===0?0xe66b39:goods,i*1.38+(j%3-1)*.36,1.68,.03+Math.floor(j/3)*.42,.21,.22,.21);
    }
    const body=world.addObstacle(x,y-1,z,2.65,4.38,'market-stall');
    Object.assign(body,{shape:'box',angle:yaw,halfWidth:2.35,halfDepth:1.21});
    const roof=world.addObstacle(x,y+2.92,z,3,1.19,'market-awning');
    Object.assign(roof,{shape:'box',angle:yaw,halfWidth:2.5,halfDepth:1.56});
  }
  // Low polygon paving follows the slope from the hearth to the stalls.
  for(const [ax,az,bx,bz] of [[-4,4,-7,13],[-7,13,-4,18],[-7,13,1,12]]){
    const n=Math.ceil(Math.hypot(bx-ax,bz-az)/1.38);
    for(let i=0;i<n;i++){
      const x=ax+(bx-ax)*i/n,z=az+(bz-az)*i/n;
      piece(paver,i%2?0xab9881:0x958a78,x,world.heightAt(x,z)-.14,z,.78,.4,.65,i*1.72);
    }
  }
  box.dispose();fruit.dispose();paver.dispose();
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  const market=new THREE.Mesh(geometry,new THREE.MeshLambertMaterial({vertexColors:true}));
  market.name='FEIRA_DO_REFUGIO';
  market.receiveShadow=true;
  world.scene.add(market);
  return market;
}
