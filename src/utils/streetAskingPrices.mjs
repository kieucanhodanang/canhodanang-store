// Use explicit access descriptions. Alley width or proximity to a main road does not imply vehicle access.
function segment({kind,data}) {
  if(kind==='can-ho') return data.bedrooms===0?'Studio':data.bedrooms ? 'Căn hộ '+data.bedrooms+' PN':'Căn hộ';
  const title=data.title.toLowerCase();
  const notes=[title,data.description,...(Array.isArray(data.faq)?data.faq:[]).map(f=>f.answer),...(Array.isArray(data.highlightTags)?data.highlightTags:[]).map(t=>typeof t==='string'?t:t?.label)].join(' ').toLowerCase();
  if(/(?:^|\s)(?:kiệt|hẻm)(?:\s|$)/.test(title.replaceAll('võ văn kiệt',''))){
    if(/(?:kiệt|hẻm) (?:ô tô|oto|thông)|(?:kiệt|hẻm) (?:rộng )?[\d.,]+\s*m[, ]+thông/.test(notes))return 'Kiệt ô tô / kiệt thông';
    if(/(?:kiệt|hẻm) xe máy/.test(notes))return 'Kiệt xe máy';
    return 'Kiệt chưa rõ lối vào';
  }
  if(/mặt tiền/.test(title)&&!/(?:cách|gần|ra) mặt tiền/.test(title))return 'Mặt tiền';
  return data.propertyType==='dat-tho-cu'?'Đất khác':'Nhà khác';
}
export function streetPrices(group) {
  const rows=new Map();
  function row(label,term){
    const key=term+'/'+label;
    if(!rows.has(key))rows.set(key,{label,term,count:0,prices:[],units:[]});
    return rows.get(key);
  }
  if(group.category==='nha-dat-tho-cu')for(const label of ['Mặt tiền','Kiệt ô tô / kiệt thông','Kiệt xe máy'])row(label,'ban');
  for(const item of group.items){
    const {transaction,priceValue,areaValue}=item.data;
    const entry=row(segment(item),transaction);
    entry.count++;
    if(Number.isFinite(priceValue)&&priceValue>0){
      entry.prices.push(priceValue);
      if(Number.isFinite(areaValue)&&areaValue>0)entry.units.push(priceValue/areaValue);
    }
  }
  return [...rows.values()];
}
export function cardAlts(items){
  const seen=new Set();
  return items.map(({data},i)=>{
    let alt=data.imageAlt?.trim()||data.title;
    if(seen.has(alt))alt=data.title;
    if(seen.has(alt))alt+=' – tin '+(i+1);
    seen.add(alt);
    return alt;
  });
}
