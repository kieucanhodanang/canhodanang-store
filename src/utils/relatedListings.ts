import { sortFeaturedFirst } from './listingSort';
type Data = { title?:string|null; status?:string|null; listingStatus?:string|null; transaction?:string|null; project?:string|null; address?:string|null; ward?:string|null; district?:string|null; propertyType?:string|null; apartmentType?:string|null; projectPropertyType?:string|null; priceValue?:number|null; areaValue?:number|null; bedrooms?:number|null; date?:Date|string|number|null; featured?:boolean|null; featuredOrder?:number|string|null };
type Listing = {id:string;data:Data};
export const normalizePlace = (v:unknown) => String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim().replace(/^(phuong|xa|quan|huyen)\s+/,'');
const streetKey=(d:Data)=>d.project?'':normalizePlace(String(d.address||'').split(',')[0].trim().replace(/^đường\s+/i,''));
const sameStreet=(a:Data,b:Data)=>!!streetKey(a)&&streetKey(a)===streetKey(b)&&(!a.district||!b.district||normalizePlace(a.district)===normalizePlace(b.district));
const same = (a:unknown,b:unknown) => !!normalizePlace(a)&&normalizePlace(a)===normalizePlace(b);
const near = (a?:number|null,b?:number|null) => typeof a==='number'&&typeof b==='number'&&a>0&&b>0 ? Math.min(a,b)/Math.max(a,b) : 0;
export function relatedListings<T extends Listing>(current:Listing, entries:readonly T[], limit=4):T[] {
 const d=current.data;
 const candidates=entries.filter(({id,data:x})=>id!==current.id&&x.status==='published'&&x.listingStatus==='available'&&(x.transaction??'ban')===(d.transaction??'ban')
 && (d.project ? x.project===d.project||(!x.project&&same(d.district,x.district)) : !x.project)
 && (same(d.project,x.project)||sameStreet(d,x)||same(d.address,x.address)||same(d.ward,x.ward)||same(d.district,x.district))
 && (!d.propertyType||!x.propertyType||same(d.propertyType,x.propertyType))
 && (!d.projectPropertyType||!x.projectPropertyType||same(d.projectPropertyType,x.projectPropertyType)));
 const score=(x:Data)=>Number(same(d.project,x.project))*100+Number(sameStreet(d,x))*70+Number(same(d.address,x.address))*45+Number(same(d.ward,x.ward))*25+Number(same(d.district,x.district))*12+Number(same(d.apartmentType,x.apartmentType))*8+near(d.priceValue,x.priceValue)*8+near(d.areaValue,x.areaValue)*5+Number(d.bedrooms!=null&&d.bedrooms===x.bedrooms)*3;
 return sortFeaturedFirst(candidates).sort((a,b)=>score(b.data)-score(a.data)).slice(0,limit);
}
export function locationFilterUrl(kind:string,transaction:string|undefined|null,field:'duong'|'phuong-hien-tai'|'phuong-cu'|'khu-vuc',value:string):string {
 const rent=transaction==='cho-thue'||transaction==='cho-thue-ngay';
 const params=new URLSearchParams({[field]:value});
 if(rent){params.set('loai',kind);params.set('ky-han',transaction);}
 const base=kind==='du-an'?'/du-an/':rent?'/cho-thue/':kind==='can-ho'?'/can-ho/':'/nha-dat-tho-cu/';
 const regionSlugs: Record<string,string> = {'son tra':'son-tra','hai chau':'hai-chau','thanh khe':'thanh-khe','ngu hanh son':'ngu-hanh-son'};
 const region=kind!=='du-an'&&field==='khu-vuc'?regionSlugs[normalizePlace(value)]:undefined;
 if(region)params.delete(field);
 const query=params.toString();
 return base+(region?region+'/':'')+(query?'?'+query:'');
}
