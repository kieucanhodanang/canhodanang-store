import assert from 'node:assert/strict';
import {topStreets,siteStreets} from '../src/utils/topStreets.mjs';
const category='nha-dat-tho-cu';
const groups=Array.from({length:12},(_,i)=>({
  dimension:'duong',category,name:'Mỹ Khê '+(i+1),slug:'my-khe-'+(i+1),
  items:Array.from({length:i+1},(_,j)=>({id:i+'-'+j,kind:category,data:{address:'Mỹ Khê '+(i+1)}}))
}));
const scope=[...groups[1].items,groups[11].items[0],{...groups[11].items[1],kind:'can-ho'}];
assert.deepEqual(topStreets(groups,category,scope).map(g=>[g.slug,g.count]),[['my-khe-2',2],['my-khe-12',1]]);
assert.equal(topStreets(groups,category,[]).length,0);
assert.equal(topStreets(groups,category).length,10);
const rental={...groups[10],category:'cho-thue',items:[{kind:'can-ho',id:'rent',data:{address:'Mỹ Khê 11'}}]};
const all=[...groups,rental];
const ranked=siteStreets(all,[...all.flatMap(g=>g.items),{kind:'can-ho',id:'sale',data:{address:'Mỹ Khê 11'}}]);
assert.equal(ranked.length,10);
assert.equal(ranked[0].slug,'my-khe-11');
assert.equal(ranked[0].count,13);
assert.equal(ranked[0].pages.length,2);
assert.equal(new Set(ranked.map(s=>s.slug)).size,10);
console.log('Street rankings verified');
