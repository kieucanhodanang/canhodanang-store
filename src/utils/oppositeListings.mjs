import { placeKey, streetName } from './streetName.mjs';

const rental=t=>t==='cho-thue'||t==='cho-thue-ngay';
const key=value=>placeKey(value).replaceAll(' ','-');
const dimensionKey=(kind,data,dimension)=>key(dimension==='duong'
  ? streetName(data,{allowProject:kind==='can-ho'})
  : String(data.ward||'').trim().replace(/^(phường|xã)\s+/iu,''));

export function oppositeScope({group,kind,data}){
  if(group) return {dimension:group.dimension,slug:group.slug,name:group.name,
    rent:group.category!=='cho-thue',kind:group.category==='cho-thue'?null:group.category};
  const rent=!rental(data.transaction);
  if(data.project) return {dimension:'project',slug:data.project,kind,rent};
  if(data.manualProjectName?.trim()) return {dimension:'manual',slug:key(data.manualProjectName),name:data.manualProjectName.trim(),kind,rent};
  const name=streetName(data,{allowProject:kind==='can-ho'});
  return {dimension:'duong',slug:key(name),name,kind,rent,detail:true};
}

export function matchesOpposite(scope,row){
  const {kind,data}=row;
  if(!scope.slug||data.status!=='published'||data.listingStatus!=='available')return false;
  if(scope.kind&&scope.kind!==kind)return false;
  if(scope.rent?!rental(data.transaction):data.transaction!=='ban')return false;
  if(scope.dimension==='project')return data.project===scope.slug;
  if(scope.dimension==='manual')return !data.project&&key(data.manualProjectName)===scope.slug;
  if(scope.detail&&(data.project||data.manualProjectName?.trim()))return false;
  return dimensionKey(kind,data,scope.dimension)===scope.slug;
}
