import {readFileSync,writeFileSync} from 'node:fs';
const target='src/data/location-registry.json';
const existing=JSON.parse(readFileSync(target,'utf8'));
const incoming=JSON.parse(readFileSync(process.argv[2],'utf8'));
const key=x=>[x.category,x.dimension,x.slug].join('/');
const records=new Map(existing.map(x=>[key(x),x]));
for(const x of incoming){if(!records.has(key(x)))records.set(key(x),x);}
writeFileSync(target,JSON.stringify([...records.values()].sort((a,b)=>key(a).localeCompare(key(b))),null,2)+'\n');
