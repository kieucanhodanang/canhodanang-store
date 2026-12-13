import { getCollection } from 'astro:content';
import { sortFeaturedFirst } from './listingSort';
import registry from '../data/location-registry.json';
import { placeKey, streetName } from './streetName.mjs';
export { placeKey, streetName };
type Kind='can-ho'|'nha-dat-tho-cu';
type Dimension='duong'|'phuong';
type Category=Kind|'cho-thue';
type Row={id:string;kind:Kind;data:any};
export type LocationGroup={category:Category;dimension:Dimension;slug:string;name:string;items:Row[];districts:string[]};
const categoryOf=(kind:Kind,t?:string):Category=>t==='cho-thue'||t==='cho-thue-ngay'?'cho-thue':kind;
const wardName=(d:any)=>String(d.ward||'').trim().replace(/^(phường|xã)\s+/i,'');
export const groupUrl=(g:LocationGroup)=>'/'+g.category+'/'+g.dimension+'/'+g.slug+'/';
let cache:Promise<LocationGroup[]>|undefined;
export function locationGroups(){return cache??=buildGroups();}
async function buildGroups():Promise<LocationGroup[]>{
 const rows:Row[]=[];
 for(const kind of ['can-ho','nha-dat-tho-cu'] as const){
  for(const entry of await getCollection(kind)){if(entry.data.status==='published'&&entry.data.listingStatus==='available')rows.push({id:entry.id,kind,data:entry.data});}
 }
 const map=new Map<string,LocationGroup>();
 const retained=new Set<string>();
 for(const record of registry as Omit<LocationGroup,'items'>[]){const key=[record.category,record.dimension,record.slug].join('/');retained.add(key);map.set(key,{...record,districts:[...record.districts],items:[]});}
 for(const row of rows){
  const category=categoryOf(row.kind,row.data.transaction);
  for(const dimension of ['duong','phuong'] as const){
   const name=dimension==='duong'?streetName(row.data,{allowProject:row.kind==='can-ho'}):wardName(row.data);
   const slug=placeKey(name).replace(/ /g,'-');
   if(!slug)continue;
   const key=[category,dimension,slug].join('/');
   let g=map.get(key);
   if(!g){g={category,dimension,slug,name,items:[],districts:[]};map.set(key,g);}
   if(retained.has(key)&&dimension==='duong'&&g.districts.length&&row.data.district&&!g.districts.some(x=>placeKey(x)===placeKey(row.data.district)))continue;
   g.items.push(row);
   if(row.data.district&&!g.districts.some(x=>placeKey(x)===placeKey(row.data.district)))g.districts.push(row.data.district);
  }
 }
 return [...map.entries()].filter(([key,g])=>retained.has(key)||(g.dimension==='phuong'?g.items.length>=1:g.items.length>=3&&g.districts.length<=1)).map(([,g])=>g).map(g=>({...g,items:sortFeaturedFirst(g.items)})).sort((a,b)=>groupUrl(a).localeCompare(groupUrl(b)));
}
export function matchingGroup(groups:LocationGroup[],kind:Kind,data:any,dimension:Dimension){
 const name=dimension==='duong'?streetName(data,{allowProject:kind==='can-ho'}):wardName(data);
 const slug=placeKey(name).replace(/ /g,'-');
 return groups.find(g=>g.category===categoryOf(kind,data.transaction)&&g.dimension===dimension&&g.slug===slug&&(dimension!=='duong'||!data.district||!g.districts.length||g.districts.some(x=>placeKey(x)===placeKey(data.district))));
}

// Breadcrumb destinations are existing static region pages or generated location groups.
// Project apartments keep existing navigation and gain a street link only when a group exists.
export function listingLocationBreadcrumbs(groups:LocationGroup[],kind:Kind,data:any):{name:string;href:string}[]{
 if(data.project){
  const street=kind==='can-ho'?matchingGroup(groups,kind,data,'duong'):undefined;
  return street?[{name:street.name,href:groupUrl(street)}]:[];
 }
 const category=categoryOf(kind,data.transaction);
 const districtKey=placeKey(data.district).replace(/^quan /,'');
 const regions:Record<string,string>={'son tra':'Sơn Trà','hai chau':'Hải Châu','thanh khe':'Thanh Khê','ngu hanh son':'Ngũ Hành Sơn'};
 const crumbs:{name:string;href:string}[]=[];
 if(regions[districtKey])crumbs.push({name:regions[districtKey],href:'/'+category+'/'+districtKey.replace(/ /g,'-')+'/'});
 else {
  const ward=matchingGroup(groups,kind,data,'phuong');
  if(ward)crumbs.push({name:ward.name,href:groupUrl(ward)});
 }
 const street=matchingGroup(groups,kind,data,'duong');
 if(street)crumbs.push({name:street.name,href:groupUrl(street)});
 return crumbs;
}
