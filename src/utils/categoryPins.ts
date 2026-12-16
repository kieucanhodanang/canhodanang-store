type Pin = { house?: string; apartment?: string };
type Listing = {id:string;data:{featured?:boolean}};
/** The input is already filtered to available listings of the current transaction. */
export function selectCategoryPins<T extends Listing>(items:T[],custom:boolean,rows:Pin[],kind:(item:T)=>string):T[]{
  if(!custom)return items.filter(item=>item.data.featured===true).slice(0,6);
  const result:T[]=[];const seen=new Set<T>();
  for(const row of (Array.isArray(rows)?rows:[]).slice(0,6)){
    if(!row||Boolean(row.house)===Boolean(row.apartment))continue;
    const id=row.house||row.apartment;
    const type=row.house?'nha-dat-tho-cu':'can-ho';
    const match=items.find(item=>item.data.featured===true&&item.id===id&&kind(item)===type);
    if(match&&!seen.has(match)){seen.add(match);result.push(match);}
  }
  return result;
}
