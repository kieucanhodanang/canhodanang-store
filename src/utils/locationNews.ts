import { placeKey, groupUrl, type LocationGroup } from './locationGroups';
const keys = (values: unknown) => Array.isArray(values) ? values.map(v=>placeKey(v).replace(/^(duong|phuong|xa|quan) /,'')).filter(Boolean) : [];
const contains = (value: unknown, key: string) => !!key && (' '+placeKey(value)+' ').includes(' '+key+' ');
export function locationNewsScore(group: LocationGroup, data: any) {
  const selected = data.relatedLocationCategories || [];
  if (selected.length && !selected.includes(group.category)) return 0;
  if (!selected.length && ((data.category==='can-ho' && group.category==='nha-dat-tho-cu') || (data.category==='tho-cu' && group.category==='can-ho') || data.category==='du-an' || data.project)) return 0;
  const key=placeKey(group.name);
  const streets=keys(data.relatedStreets), wards=keys(data.relatedWards), districts=keys(data.relatedDistricts);
  const groupDistricts=group.districts.map(placeKey);
  if (group.dimension==='duong' && streets.includes(key)) return 100;
  if (districts.length && groupDistricts.length && !districts.some(d=>groupDistricts.includes(d))) return 0;
  const groupWards=[...new Set(group.items.map(x=>placeKey(x.data.ward).replace(/^(phuong|xa) /,'')))].filter(Boolean);
  const explicit=group.dimension==='duong'?streets:wards;
  if (explicit.includes(key)) return 100;
  if (contains(data.title,key)) return 80;
  if (contains(data.focusKeyword,key)) return 60;
  if (contains(data.description,key)||contains(data.seoDescription,key)||(data.secondaryKeywords||[]).some((v:string)=>contains(v,key))) return 40;
  // General area news only when the title/explicit tags establish a relevant area.
  if (group.dimension==='duong' && groupWards.some(w=>wards.includes(w)||contains(data.title,'phuong '+w))) return 20;
  if (groupDistricts.some(d=>districts.includes(d)||contains(data.title,d)) && ['thi-truong','tho-cu','can-ho','ha-tang-quy-hoach','dau-tu'].includes(data.category)) return 10;
  return 0;
}
export function newsLocationGroups(groups: LocationGroup[], data: any) {
  return groups.map(g=>({g,score:locationNewsScore(g,data)})).filter(x=>x.score>=40)
    .sort((a,b)=>b.score-a.score||groupUrl(a.g).localeCompare(groupUrl(b.g))).slice(0,8).map(x=>x.g);
}
