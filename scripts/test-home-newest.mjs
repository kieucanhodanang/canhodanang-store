import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync('dist/index.html','utf8');
const source=readFileSync('src/pages/index.astro','utf8');
const all=JSON.parse(readFileSync('dist/search-index.json','utf8')).filter(x=>x.showOnHome);
const rent=x=>['cho-thue','cho-thue-ngay'].includes(x.transaction);
const sections=[
 ['can-ho-ban',x=>x.type==='can-ho'&&x.transaction==='ban'],
 ['tho-cu',x=>x.type==='nha-dat-tho-cu'&&x.transaction==='ban'&&!x.project],
 ['can-ho-thue',rent],
 ['biet-thu',x=>x.type==='nha-dat-tho-cu'&&x.transaction==='ban'&&x.project==='vinhomes-hai-van-bay']
];
const id=x=>x.url.split('/').filter(Boolean).at(-1);
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
for(const [section,filter] of sections){
 const block=html.match(new RegExp('<section\\b[^>]*\\bid="'+section+'"[^>]*>[\\s\\S]*?<\\/section>'))?.[0];
 assert.ok(block,'Missing section '+section);
 const cards=[...block.matchAll(/<a\b[^>]*class="[^"]*\bcnd-property-card\b[^"]*"[^>]*>[\s\S]*?<\/a>/g)].map(m=>m[0]);
 const expected=all.filter(filter).sort((a,b)=>b.publishedAt-a.publishedAt||a.title.localeCompare(b.title,'vi')||id(a).localeCompare(id(b),'vi')).slice(0,6);
 assert.deepEqual(cards.map(x=>x.match(/\bhref="([^"]+)"/)?.[1]),expected.map(x=>x.url),'Homepage newest order: '+section);
 for(const [i,c] of cards.entries()){
  const x=expected[i];
  assert.equal(c.includes('class="listing-highlight-labels"'),Boolean(x.featured),'Featured label: '+x.url);
  if(x.featured){
   for(const tag of new Set(x.highlightTags.length?x.highlightTags:['Nổi bật']))assert.ok(c.includes(esc(tag)),'Missing highlight '+tag+' '+x.url);
  }
  assert.equal(c.includes('class="listing-video-ribbon"'),Boolean(x.hasVideo),'Video label: '+x.url);
  assert.ok(c.includes('listing-posted-date')||!x.publishedAt,'Posting date: '+x.url);
 }
 console.log(section+': '+cards.length+' newest listings verified');
}
assert.ok(!/\.home-listing-card:nth-child\([^)]*\)\s*\{[^}]*display\s*:\s*none/.test(source),'Mobile hides homepage cards');
console.log('Homepage newest six, labels, dates and mobile visibility verified');
