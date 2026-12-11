export function visibleHighlightTags(raw, featured=false, showUnpinnedTags=false){
 const tags=Array.isArray(raw)?Array.from(new Set(raw.map(x=>typeof x==='string'?x:x?.label).filter(x=>typeof x==='string'&&x.trim()).map(x=>x.trim()))).slice(0,3):[];
 return showUnpinnedTags?tags:tags.length&&featured?tags:featured?['Nổi bật']:[];
}
