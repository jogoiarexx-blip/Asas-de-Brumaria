// Local u runs across the quay, v follows the original southeast pier.
const dx=Math.cos(1.02),dz=Math.sin(1.02);
export const PORT_YAW=Math.atan2(dx,dz);
export const portPoint=(u,v)=>({x:dz*u+dx*v,z:dz*v-dx*u});
export const DECK_Y=.65;
export const DOCKS=[
  // u, v, width, length. The central stretch is the original pier.
  [0,84.75,3.2,7],[0,102.8,3.2,29.6],[0,119,3.2,3.4],
  [-10,125,42,9],[-28,137.5,5,16],[-9,136,5,13]
];
export function onDeck(x,z){
  if(z<69||z>145||x<30||x>84)return false;
  const u=dz*x-dx*z,v=dx*x+dz*z;
  return DOCKS.some(([a,b,w,d])=>Math.abs(u-a)<=w/2&&Math.abs(v-b)<=d/2);
}
export function clearHarborPath(x,z){
  const v=dx*x+dz*z;
  return v>24&&v<110&&Math.abs(dz*x-dx*z)<5;
}
export const SEA_ROUTES=[
  {x:-7,z:168,rx:43,rz:19,seconds:63,phase:0,color:0x179691},
  {x:129,z:139,rx:35,rz:24,seconds:74,phase:2,color:0xb44129},
  {x:69,z:317,rx:28,rz:123,seconds:138,phase:4,color:0x315d9c}
];
export function sailPose(route,time,out={}){
  const a=time*Math.PI*2/route.seconds+route.phase,c=Math.cos(a),s=Math.sin(a);
  out.x=route.x+route.rx*c;
  out.z=route.z+route.rz*s;
  out.yaw=Math.atan2(-route.rx*s,route.rz*c);
  out.y=-.9+.1*Math.sin(time*1.2+route.phase);
  return out;
}
