/** Distance to the shoreline rather than the island centre, with hysteresis.
 * The original 2048px PBR quality is preserved close to the observer. */
export const TERRAIN_LOD=Object.freeze({
  highEnter:115,highLeave:185,
  mediumEnter:295,mediumLeave:375,
  lowEnter:620,lowLeave:740,
  evictionSeconds:18,
  batchUploads:1
});

export function coastDistance(observer,island){
  if(!observer||!island||!Number.isFinite(observer.x)||!Number.isFinite(observer.z))
    return Infinity;
  return Math.max(0,Math.hypot(observer.x-island.x,observer.z-island.z)-(island.r??0));
}
/** Profile governs the highest resolution; observer distance selects LOD. */
export function islandTextureLevel(observer,island,quality='balanced',previous=null){
  const distance=coastDistance(observer,island);
  const high=quality==='quality';
  if(high&&distance<=(previous==='desktop'?TERRAIN_LOD.highLeave:TERRAIN_LOD.highEnter))
    return 'desktop';
  if(distance<=(previous==='mobile'||previous==='desktop'
    ?TERRAIN_LOD.mediumLeave:TERRAIN_LOD.mediumEnter))return 'mobile';
  if(distance<=(previous==='low'||previous==='mobile'||previous==='desktop'
    ?TERRAIN_LOD.lowLeave:TERRAIN_LOD.lowEnter))return 'low';
  return null;
}

export function prioritizeIslandLevels(observer,islands,quality,previous=new Map()){
  return islands.map(island=>({island,edge:coastDistance(observer,island),
    level:islandTextureLevel(observer,island,quality,previous.get(island.name))}))
    .sort((a,b)=>a.edge-b.edge);
}

// Target for active terrain maps, including the mip chain. Reserve one
// 512px preview per biome for transitions. Decoding and GPU driver storage
// are separate, and a previous level can remain bound during a swap.
export const TERRAIN_MIB={economy:20,balanced:32,quality:72};
export function budgetTerrainLevels(ranked,quality,registrations,kinds){
  const limit=TERRAIN_MIB[quality]??TERRAIN_MIB.balanced;
  // One 512 RGBA map with mipmaps costs 4/3 MiB. A desktop pair costs 32 units.
  const active=new Set();
  let units=kinds;
  for(const item of ranked){
    if(!item.level||item.level==='low')continue;
    const kind=registrations.get(item.island.name)?.kind;
    if(!kind)continue;
    while(item.level!=='low'){
      const key=kind+'/'+item.level;
      if(active.has(key))break;
      const cost=item.level==='desktop'?32:4;
      if((units+cost)*4<=limit*3){
        units+=cost;active.add(key);break;
      }
      item.level=item.level==='desktop'?'mobile':'low';
    }
  }
  return {limit,planned:units*4/3};
}
