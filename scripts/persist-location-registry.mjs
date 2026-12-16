import {readFileSync,writeFileSync} from 'node:fs';
import {mergeLocationProfiles,locationCategories,districtRecords,flattenLocationProfiles,splitLocationProfiles} from '../src/utils/locationSeoDefaults.mjs';
const target='src/data/location-registry.json';
const existing=JSON.parse(readFileSync(target,'utf8'));
const incoming=JSON.parse(readFileSync(process.argv[2],'utf8'));
const key=x=>[x.category,x.dimension,x.slug].join('/');
const records=new Map(existing.map(x=>[key(x),x]));
for(const x of incoming){
  const previous=records.get(key(x));
  if(!previous) records.set(key(x),x);
  else if(x.dimension==='duong'){
    previous.districts=[...new Set([...previous.districts,...x.districts])];
  }
}
const merged = [...records.values()].sort((a,b)=>key(a).localeCompare(key(b)));
const files=Object.fromEntries(locationCategories.map(c=>[c,'src/data/location-seo/'+c+'.json']));
const groups=Object.fromEntries(locationCategories.map(c=>[c,JSON.parse(readFileSync(files[c],'utf8'))]));
const seo=mergeLocationProfiles({profiles:flattenLocationProfiles(groups)},[...merged,...districtRecords]);
const next=splitLocationProfiles(seo.profiles);
writeFileSync(target,JSON.stringify(merged,null,2)+'\n');
for(const c of locationCategories)writeFileSync(files[c],JSON.stringify(next[c],null,2)+'\n');
