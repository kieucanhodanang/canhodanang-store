// Use only the CMS frontage, never the alley width or the road width.
export function houseCardFields(data) {
  const area=Number(data.areaValue)>0 ? Number(data.areaValue).toLocaleString('vi-VN',{maximumFractionDigits:3}) : String(data.area || '').trim().replace(/\s*(m²|m2|㎡|mét vuông)$/iu,'').trim();
  const raw=String(data.frontage ?? '').trim().replace(/^(?:ngang|mặt tiền)\s*:?\s*/iu,'');
  const width=raw.replace(/(\d)\.(?=\d)/g,'$1,').replace(/\s*(?:m|mét)$/iu,'').trim();
  const valid=width && !/^(?:0+(?:,0+)?|[-—]|null|undefined)$/i.test(width);
  const bedrooms=Number(data.bedrooms);
  const rental=['cho-thue','cho-thue-ngay'].includes(data.transaction);
  const floors=Number(String(data.floors??'').replace(',','.'));
  const fields=[];
  if(area)fields.push({icon:'area',label:(Number(data.areaValue)>0?area:area.replace('.',','))+' m²',title:'Diện tích'});
  if(!rental&&valid)fields.push({icon:'width',label:width+(/\d$/.test(width)?' m':''),title:'Chiều ngang'});
  if(Number.isInteger(bedrooms)&&bedrooms>0)fields.push({icon:'bed',label:bedrooms+' PN',title:'Phòng ngủ'});
  if(rental&&Number.isFinite(floors)&&floors>0)fields.push({icon:'floor',label:floors===1.5?'Mê lửng':floors.toLocaleString('vi-VN')+' tầng',title:'Số tầng'});
  return fields;
}
export const houseCardSummary=data=>houseCardFields(data).map(f=>(f.icon==='width'?'↔ ':'')+f.label).join(' · ');
