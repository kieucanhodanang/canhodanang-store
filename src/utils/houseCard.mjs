// Use only the CMS frontage, never the alley width or the road width.
export function houseCardFields(data) {
  const area=Number(data.areaValue)>0 ? Number(data.areaValue).toLocaleString('vi-VN',{maximumFractionDigits:3}) : String(data.area || '').trim().replace(/\s*(m²|m2|㎡|mét vuông)$/iu,'').trim();
  const raw=String(data.frontage ?? '').trim().replace(/^(?:ngang|mặt tiền)\s*:?\s*/iu,'');
  const width=raw.replace(/(\d)\.(?=\d)/g,'$1,').replace(/\s*(?:m|mét)$/iu,'').trim();
  const valid=width && !/^(?:0+(?:,0+)?|[-—]|null|undefined)$/i.test(width);
  const bedrooms=Number(data.bedrooms);
  return [
    {icon:'area',label:area?(Number(data.areaValue)>0?area:area.replace('.',','))+' m²':'Diện tích —',title:'Diện tích'},
    {icon:'width',label:'Ngang '+(valid?width+(/\d$/.test(width)?' m':''):'—'),title:'Mặt tiền'},
    ...(Number.isInteger(bedrooms)&&bedrooms>0?[{icon:'bed',label:bedrooms+' PN',title:'Phòng ngủ'}]:[])
  ];
}
export const houseCardSummary=data=>houseCardFields(data).map(f=>f.label).join(' · ');
