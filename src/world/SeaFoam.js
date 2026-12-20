// Both surf bands keep their own phase. A newly streamed island starts
// transparent while beaches already in view keep their current wave.
export function updateSurf(coasts,fades,time){
  for(const [id,bands] of coasts){
    const fade=fades.get(id)??1;
    for(let i=0;i<bands.length;i++){
      const surge=Math.sin(time*1.3+i*1.9);
      bands[i].position.y=surge*.045;
      bands[i].material.opacity=fade*(i===0?.32:.2)*(.76+.24*surge);
    }
  }
}
