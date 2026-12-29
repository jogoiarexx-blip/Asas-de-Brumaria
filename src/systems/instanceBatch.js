// Matrices are packed from slot zero. A hidden batch can miss several renders,
// so replace the previous dirty range instead of accumulating stale uploads.
export function commitInstances(mesh,count){
  mesh.count=count;
  mesh.visible=count>0;
  const attribute=mesh.instanceMatrix;
  attribute.clearUpdateRanges();
  if(!count)return;
  attribute.addUpdateRange(0,count*attribute.itemSize);
  attribute.needsUpdate=true;
}
