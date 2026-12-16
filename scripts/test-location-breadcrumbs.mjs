import assert from 'node:assert/strict';
import { readdir, readFile, access } from 'node:fs/promises';
import { join } from 'node:path';
import { streetName, placeKey } from '../src/utils/streetName.mjs';

for(const [address,expected] of [
 ['Ngô Quyền','Ngô Quyền'],
 ['Ngô Quang Huy','Ngô Quang Huy'],
 ['Ngõ 8 Ngô Quyền','Ngô Quyền'],
 ['Hàm Nghi','Hàm Nghi'],
 ['72 Hàm Nghi','Hàm Nghi'],
 ['Số 72 Hàm Nghi','Hàm Nghi'],
 ['72A Hàm Nghi','Hàm Nghi'],
 ['72/3 Hàm Nghi, Thanh Khê','Hàm Nghi'],
 ['125 Nguyễn Văn Linh','Nguyễn Văn Linh'],
 ['Kiệt 88 Lương Thế Vinh','Lương Thế Vinh'],
 ['72',''],
 ['2 Tháng 9',''],
 ['30 Tháng 4',''],
 ['72 Chung cư Hoàng Anh Gia Lai',''],
 ['K71 Lê Hữu Trác','Lê Hữu Trác'],
 ['Kiệt Lê Hữu Trác','Lê Hữu Trác'],
 ['K199 Nguyễn Phước Nguyên','Nguyễn Phước Nguyên'],
 ['K60 Trưng Nữ Vương, Hải Châu','Trưng Nữ Vương'],
 ['kiệt Trần Cao Vân','Trần Cao Vân'],
 ['Kiệt K71/2 Lê Hữu Trác','Lê Hữu Trác'],
 ['Mặt tiền đường Hoàng Diệu','Hoàng Diệu'],
 ['Nguyễn Công Trữ','Nguyễn Công Trứ'],
 ['Nại Hiên Đông 9','Nại Hiên Đông 9'],
 ['Mỹ Khê 8','Mỹ Khê 8'],
 ['Khu dân cư',''],
 ['Gần biển',''],
 ['K71',''],
]){
 assert.equal(streetName({address}),expected,address);
}
assert.equal(streetName({address:'Lê Hữu Trác',project:'test'}),'');
assert.equal(streetName({address:'Võ Văn Kiệt',project:'the-legend-danang'},{allowProject:true}),'Võ Văn Kiệt');
assert.equal(streetName({address:'The Legend Danang',project:'the-legend-danang'},{allowProject:true}),'');
assert.equal(streetName({address:'Sơn Trà',district:'Sơn Trà'}),'');
assert.equal(placeKey('Nguyễn Công Trữ'),placeKey('Nguyễn Công Trứ'));
// The three HAGL rental listings must share the same location key.
const hamNghiAddresses = ['Hàm Nghi', '72 Hàm Nghi', '72 Hàm Nghi'];
assert.deepEqual(hamNghiAddresses.map(address => placeKey(streetName({address, ward:'Thanh Khê', district:'Thanh Khê'}))), ['ham nghi','ham nghi','ham nghi']);
console.log('Street grouping tests passed.');

if(process.argv.includes('--dist')){
 const site='https://canhodanang.store';
 const walk=async dir=>{const out=[];for(const item of await readdir(dir,{withFileTypes:true})){const path=join(dir,item.name);if(item.isDirectory())out.push(...await walk(path));else if(item.name==='index.html')out.push(path);}return out;};
 const attrs=tag=>Object.fromEntries([...tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map(m=>[m[1].toLowerCase(),m[2]??m[3]]));
 const decode=s=>s.replace(/&amp;/g,'&').replace(/&quot;|&#34;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>');
 const registry=JSON.parse(await readFile('dist/location-registry.json','utf8'));
 const preserved=JSON.parse(await readFile('src/data/location-registry.json','utf8'));
 const groupPath=g=>'/'+g.category+'/'+g.dimension+'/'+g.slug+'/';
 const known=new Set(registry.map(groupPath));
 for(const group of preserved)assert.ok(known.has(groupPath(group)),'Lost retained group '+groupPath(group));
 for(const path of known)await access('dist'+path+'index.html');
 let listings=0, streets=0;
 for(const file of await walk('dist')){
  const html=await readFile(file,'utf8');
  if(!html.includes('RealEstateListing'))continue;
  const nodes=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].filter(m=>attrs(m[1]).type==='application/ld+json').flatMap(m=>{const doc=JSON.parse(m[2]);return doc['@graph']||[doc];});
  const listing=nodes.find(n=>[n['@type']].flat().includes('RealEstateListing'));
  if(!listing)continue;
  listings++;
  // Related ward link must not duplicate the old-district navigation.
  const anchors=[...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)];
  const wardLink=anchors.find(m=>(attrs(m[1]).class||'').split(/\s+/).includes('related-more'));
  const districtLink=anchors.find(m=>(attrs(m[1]).class||'').split(/\s+/).includes('detail-region-link'));
  if(wardLink){
   const u=new URL(decode(attrs(wardLink[1]).href),site);
   assert.ok(u.pathname.includes('/phuong/')||u.searchParams.has('phuong-hien-tai'),file+' related-more must target current ward');
   if(u.pathname.includes('/phuong/'))assert.ok(known.has(u.pathname),file+' unknown ward group');
   await access('dist'+decodeURIComponent(u.pathname)+'index.html');
   if(districtLink)assert.notEqual(u.href,new URL(decode(attrs(districtLink[1]).href),site).href,file+' duplicate ward/district links');
  }
  if(districtLink)assert.match(districtLink[2],/quận\s+[^<]+\s+cũ/iu,file+' old-district link label missing');
  for(const section of html.matchAll(/<section\b([^>]*)>([\s\S]*?)<\/section>/gi)){
   if(!(attrs(section[1]).class||'').split(/\s+/).includes('detail-location-links'))continue;
   for(const small of section[2].matchAll(/<small\b[^>]*>([\s\S]*?)<\/small>/gi))assert.match(small[1],/^\s*\d+\s+(?:tin|căn)\s/iu,file+' missing space in listing count');
  }
  const schema=nodes.find(n=>n['@id']===listing.breadcrumb?.['@id']);
  assert.ok(schema,file+' missing BreadcrumbList');
  const nav=[...html.matchAll(/<nav\b([^>]*)>([\s\S]*?)<\/nav>/gi)].find(m=>(attrs(m[1]).class||'').split(/\s+/).includes('breadcrumbs'));
  assert.ok(nav,file+' missing visible breadcrumbs');
  const links=[...nav[2].matchAll(/<a\b([^>]*)>/gi)].map(m=>new URL(decode(attrs(m[1]).href),site).href);
  const items=schema.itemListElement;
  assert.deepEqual(links,items.slice(0,-1).map(x=>x.item),file+' visible/schema breadcrumbs differ');
  assert.equal(items.at(-1).item,listing.url,file+' final breadcrumb differs from canonical listing URL');
  for(const href of links){
   const u=new URL(href);
   assert.equal(u.origin,site,file+' external breadcrumb');
   assert.ok(u.pathname.endsWith('/'),file+' malformed breadcrumb '+href);
   await access('dist'+decodeURIComponent(u.pathname)+'index.html');
   if(u.pathname.includes('/duong/')){assert.ok(known.has(u.pathname),file+' street not in generated groups');streets++;}
  }
 }
 assert.ok(listings>0,'No listing breadcrumbs verified');
 assert.ok(streets>0,'No street breadcrumb verified');
 console.log('Verified '+listings+' listing breadcrumbs, '+streets+' street links and '+known.size+' retained/generated locations.');
}
