import { sortFeaturedFirst } from './listingSort';
import { relatedLocationTier, normalizePlace } from './listingLocationMatch.mjs';
export { normalizePlace };
type Data = { title?:string|null; status?:string|null; listingStatus?:string|null; transaction?:string|null; project?:string|null; manualProjectName?:string|null; address?:string|null; ward?:string|null; district?:string|null; propertyType?:string|null; apartmentType?:string|null; projectPropertyType?:string|null; priceValue?:number|null; areaValue?:number|null; bedrooms?:number|null; date?:Date|string|number|null; featured?:boolean|null; featuredOrder?:number|string|null };
type Listing = {id:string;data:Data & {description?:string|null};body?:string|null};
const same = (a:unknown,b:unknown) => !!normalizePlace(a)&&normalizePlace(a)===normalizePlace(b);
const near = (a?:number|null,b?:number|null) => typeof a==='number'&&typeof b==='number'&&a>0&&b>0 ? Math.min(a,b)/Math.max(a,b) : 0;
export function relatedListings<T extends Listing>(current:Listing, entries:readonly T[], limit=6):T[] {
 const d=current.data;
 const scores=new Map<T,number>();
 for(const item of entries){
  const x=item.data;
  if(item.id===current.id || x.status!=='published' || x.listingStatus!=='available' ||
     (x.transaction??'ban')!==(d.transaction??'ban') ||
     (d.propertyType && x.propertyType && !same(d.propertyType,x.propertyType)) ||
     (d.projectPropertyType && x.projectPropertyType && !same(d.projectPropertyType,x.projectPropertyType)))continue;
  const rank=relatedLocationTier(current,item);
  if(rank)scores.set(item,rank*100+Number(same(d.apartmentType,x.apartmentType))*8+
    near(d.priceValue,x.priceValue)*8+near(d.areaValue,x.areaValue)*5+
    Number(d.bedrooms!=null&&d.bedrooms===x.bedrooms)*3);
 }
 return sortFeaturedFirst([...scores.keys()]).sort((a,b)=>scores.get(b)!-scores.get(a)!)
   .slice(0,Math.max(0,Math.min(6,limit)));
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
