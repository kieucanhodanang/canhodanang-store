import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {placeKey} from '../src/utils/streetName.mjs';
import {locationProfilePath,districtRecords,locationCategories,flattenLocationProfiles,mergeLocationProfiles,splitLocationProfiles} from '../src/utils/locationSeoDefaults.mjs';
const registry=JSON.parse(readFileSync('dist/location-registry.json','utf8'));
const index=JSON.parse(readFileSync('dist/search-index.json','utf8'));
const groups=Object.fromEntries(locationCategories.map(c=>[c,JSON.parse(readFileSync('src/data/location-seo/'+c+'.json','utf8'))]));
const profiles=splitLocationProfiles(mergeLocationProfiles({profiles:flattenLocationProfiles(groups)},[...registry,...districtRecords]).profiles);
const known=new Set(registry.map(locationProfilePath));
for(const x of index){
 const slug=placeKey(String(x.ward||'').trim().replace(/^(phường|xã)\s+/i,'')).replace(/ /g,'-');
 if(!slug)continue;
 const cat=['cho-thue','cho-thue-ngay'].includes(x.transaction)?'cho-thue':x.type;
 assert.ok(known.has('/'+cat+'/phuong/'+slug+'/'),'Missing ward page '+cat+'/'+slug);
}
for(const category of locationCategories){
 for(const r of profiles[category].phuong){
  assert.ok(known.has(r.path),'Missing registered ward '+r.path);
  assert.ok(existsSync('dist'+r.path+'index.html'),'Missing ward HTML '+r.path);
 }
 for(const path of ['/'+category+'/',...districtRecords.filter(x=>x.category===category).map(locationProfilePath)]){
  const html=readFileSync('dist'+path+'index.html','utf8');
  const nav=html.match(/<nav\b[^>]*class="[^"]*\bcategory-ward-links\b[^"]*"[^>]*>[\s\S]*?<\/nav>/)?.[0]||'';
  assert.ok(!nav.includes('?phuong-hien-tai='),'Filter query used for ward SEO link '+path);
  for(const m of nav.matchAll(/href="([^"]+)"/g)){
   assert.ok(known.has(m[1]),'Broken ward link '+m[1]);
   assert.ok(m[1].startsWith('/'+category+'/phuong/'),'Wrong ward path '+m[1]);
  }
 }
 for(const r of profiles[category].quan){
  const html=readFileSync('dist'+r.path+'index.html','utf8');
  assert.ok(html.includes('https://canhodanang.store'+r.path),'District canonical missing '+r.path);
  assert.ok(!r.path.includes('/phuong/'),'District path changed');
 }
}
for(const x of index){
 const category=['cho-thue','cho-thue-ngay'].includes(x.transaction)?'cho-thue':x.type;
 const html=readFileSync('dist'+x.url+'index.html','utf8');
 for(const section of html.matchAll(/<section\b[^>]*data-detail-location="(ward|district)"[^>]*>[\s\S]*?<\/section>/g)){
  for(const m of section[0].matchAll(/href="([^"]+)"/g)){
   assert.ok(existsSync('dist'+m[1]+'index.html'),'Broken detail location link '+m[1]);
   if(section[1]==='ward')assert.ok(known.has(m[1])&&m[1].startsWith('/'+category+'/phuong/'),'Detail ward link must be canonical '+m[1]);
   else assert.ok(districtRecords.some(d=>d.category===category&&locationProfilePath(d)===m[1]),'Invalid detail district link '+m[1]);
  }
 }
 const nav=html.match(/<nav\b[^>]*class="[^"]*\bdetail-back-links\b[^"]*"[^>]*>[\s\S]*?<\/nav>/)?.[0];
 assert.ok(nav,'Missing detail navigation '+x.url);
 assert.ok(!/[←→]/.test(nav),'Unexpected arrow in detail footer '+x.url);
}
console.log('Ward slug pages, grouped CMS profiles, sidebar links, and district URLs verified.');
