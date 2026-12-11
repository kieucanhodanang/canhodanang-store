import {readFileSync,writeFileSync} from 'node:fs';
import {mergeLocationProfiles} from '../src/utils/locationSeoDefaults.mjs';
const target='src/data/location-registry.json';
const existing=JSON.parse(readFileSync(target,'utf8'));
const incoming=JSON.parse(readFileSync(process.argv[2],'utf8'));
const key=x=>[x.category,x.dimension,x.slug].join('/');
const records=new Map(existing.map(x=>[key(x),x]));
for(const x of incoming){if(!records.has(key(x)))records.set(key(x),x);}
const merged = [...records.values()].sort((a,b)=>key(a).localeCompare(key(b)));
const seoTarget='src/data/location-seo.json';
const seo = mergeLocationProfiles(JSON.parse(readFileSync(seoTarget,'utf8')), merged);
writeFileSync(target,JSON.stringify(merged,null,2)+'\n');
writeFileSync(seoTarget,JSON.stringify(seo,null,2)+'\n');
