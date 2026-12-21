// Three r180 can reuse the previous shadow pass's skeleton on the next
// color pass. When leaving the shadow camera in one step (portal, fast
// movement), the actor root moves but the skin can remain at the old pose.
// Only refresh the visible player's rigs, once per skeleton and render.
export function syncFlightSkin(root){
  const drawn=new WeakMap();
  root.traverse(mesh=>{
    if(!mesh.isSkinnedMesh)return;
    const previous=mesh.onBeforeRender;
    mesh.onBeforeRender=function(renderer,...args){
      previous.call(this,renderer,...args);
      if(!renderer.shadowMap.enabled)return;
      const frame=renderer.info.render.frame;
      if(drawn.get(this.skeleton)===frame)return;
      this.skeleton.update();
      drawn.set(this.skeleton,frame);
    };
  });
}
