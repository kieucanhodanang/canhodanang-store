import { placeKey, streetName } from './streetName.mjs';
export const normalizePlace=value=>placeKey(value).replace(/^(phuong|xa|quan|huyen) /,'');
const same=(a,b)=>!!normalizePlace(a)&&normalizePlace(a)===normalizePlace(b);
const phrase=(text,key)=>!!key&&(' '+placeKey(text)+' ').includes(' '+key+' ');
const projectKeys=d=>[d.project,d.projectName,d.manualProjectName].map(placeKey).filter(Boolean);
export const listingStreet=d=>placeKey(streetName(d));
export function locationTier(a,b){
 const ap=projectKeys(a),bp=projectKeys(b);
 if(ap.some(k=>bp.includes(k)))return 3;
 const as=listingStreet(a),bs=listingStreet(b);
 if(!ap.length&&!bp.length&&as&&as===bs&&(!a.district||!b.district||same(a.district,b.district)||same(a.ward,b.ward)))return 2;
 if(same(a.ward,b.ward))return 1;
 return 0;
}
function aliases(d){
 const out=[];
 const add=(kind,value)=>{const key=kind==='project'?placeKey(value):normalizePlace(value);if(key.length>=3)out.push({kind,key});};
 for(const p of projectKeys(d)){add('project',p);const short=p.replace(/^(du an|chung cu|can ho) /,'').replace(/ (da nang|danang)$/,'');if(short!==p)add('project',short);}
 add('street',listingStreet(d));
 add('ward',d.ward);add('oldWard',d.oldWard);add('district',d.district);
 return out;
}
// Recognize actual location names first. Never use descriptions to match a location.
export function createListingSearch(tokens,inventory){
 const query=placeKey(tokens.join(' '));
 if(!query)return ()=>true;
 const known=new Map();
 for(const d of inventory)for(const a of aliases(d)){
   if(!phrase(query,a.key))continue;
   const k=a.kind+':'+a.key;known.set(k,a);
 }
 const matches=[...known.values()].sort((a,b)=>b.key.length-a.key.length);
 // Do not interpret a shorter name inside a longer project/street as another location.
 const chosen=matches.filter(a=>!matches.some(b=>b.key!==a.key&&phrase(b.key,a.key)));
 const groups=new Map();
 for(const a of chosen){if(!groups.has(a.key))groups.set(a.key,new Set());groups.get(a.key).add(a.kind);}
 for(const [key,kinds] of groups){
  if(phrase(query,'phuong '+key)||phrase(query,'xa '+key)){if(kinds.has('ward')||kinds.has('oldWard')){kinds.delete('district');}}
  if(phrase(query,'quan '+key)&&kinds.has('district')){kinds.clear();kinds.add('district');}
  if(phrase(query,'duong '+key)&&kinds.has('street')){kinds.clear();kinds.add('street');}
 }
 let remaining=' '+query+' ';
 for(const key of groups.keys())remaining=remaining.replace(' '+key+' ',' ');
 const rest=placeKey(remaining).split(' ').filter(x=>x&&!['duong','phuong','xa','quan','huyen','da','nang','danang','du','an','gan','tai','o','khu','vuc'].includes(x));
 return d=>{
  const actual=aliases(d);
  for(const [key,kinds] of groups){if(!actual.some(a=>a.key===key&&kinds.has(a.kind)))return false;}
  const title=[d.title,d.address,d.projectName,d.manualProjectName,d.project,d.ward,d.oldWard,d.district,d.searchType].filter(Boolean).join(' ');
  // Non-location search remains available, without incidental mentions in description.
  // Match whole words, not fragments such as "an" in "thanh".
  if(!groups.size){
   if(/^(duong|phuong|xa|quan|huyen|du an) /.test(query))return false;
   return phrase(title,query)||tokens.every(t=>phrase(title,placeKey(t)));
  }
  return rest.every(t=>phrase(title,t));
 };
}

// Keep street families local to recommendations. Search, URLs and street pages
// still distinguish numbered roads. Never trim a date such as 30 Tháng 4.
function family(key) {
 const base=key.replace(/ \d+[a-z]?$/, '');
 return /^[a-z]+(?: [a-z]+)+$/.test(base) && !base.endsWith(' thang') ? base : key;
}
const signals=new WeakMap();
function location(entry) {
 const cached=signals.get(entry);
 if(cached)return cached;
 const {data,body}=entry;
 const street=placeKey(streetName(data,{allowProject:true}));
 // Ignore cross-selling links, images and web addresses in Markdown.
 const prose=(body||'').replace(/!?\[[^\]]*\]\([^)]*\)|https?:\/\/\S+|<[^>]+>/gi,' ');
 const text=[data.title,data.description,prose].map(placeKey).join(' | ');
 const value={street,group:family(street),text:' '+text+' '};
 signals.set(entry,value);
 return value;
}
export function relatedLocationTier(a,b) {
 const x=location(a),y=location(b);
 if(x.street && x.street===y.street)return 5;
 if(x.group && x.group===y.group)return 4;
 if((x.group && y.text.includes(' '+x.group+' ')) ||
    (y.group && x.text.includes(' '+y.group+' ')))return 3;
 // Preserve project relevance for apartments without a street match.
 const fallback=locationTier(a.data,b.data);
 return fallback===3 ? 2 : fallback===1 ? 1 : 0;
}
