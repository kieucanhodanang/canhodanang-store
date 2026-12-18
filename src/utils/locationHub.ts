import { getCollection } from 'astro:content';
import { groupUrl, placeKey, type LocationGroup } from './locationGroups';
import { listingUrl } from './listingUrl';
import { collectionSchema } from './structuredData';
import { publishedNews } from './newsHub';
import { locationNewsScore } from './locationNews';
import {getLocationSeo} from './locationSeo';
import {defaultLocationProfile} from './locationSeoDefaults.mjs';
import type { LocationSeoProfile as Profile } from './locationSeo';

export async function buildLocationHub(group: LocationGroup, groups: LocationGroup[], pathname: string) {
  const projectNames = new Map((await getCollection('du-an')).filter(item => item.data.status === 'published').map(item => [item.id, item.data.title.trim().replace(/\s*[-–|,]\s*(?:TP\.?\s*)?Đà\s*Nẵng\s*$/i, '').replace(/\s+Đà\s*Nẵng\s*$/i, '').trim()]));
  const apartmentName = (data: {project?:string|null; manualProjectName?:string|null}) => projectNames.get(data.project || '') || data.manualProjectName?.trim() || '';
  const categoryLabel=group.category==='cho-thue'?'Bất động sản cho thuê':group.category==='can-ho'?'Căn hộ đang bán':'Nhà đất đang bán';
  const place=(group.dimension==='duong'?'đường ':'phường ')+group.name;
  const storedProfile=getLocationSeo(groupUrl(group));
  const profile: Profile = {...defaultLocationProfile(group), ...storedProfile};
  const title=profile?.heading?.trim() || (group.category==='nha-dat-tho-cu'?'Mua bán nhà đất':categoryLabel)+' '+place+', Đà Nẵng';
  const seoTitle=profile?.seoTitle?.trim() || title;
  const relatedNews=(await publishedNews()).map(a=>({a,score:locationNewsScore(group,a.data)})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||b.a.data.date.getTime()-a.a.data.date.getTime()).slice(0,4);
  const faq=(profile?.faq||[]).filter(f=>f.question?.trim()&&f.answer?.trim());
  const description=group.items.length?'Danh sách '+group.items.length+' tin '+categoryLabel.toLowerCase()+' tại '+place+', Đà Nẵng. Xem giá chào, diện tích và thông tin từng bất động sản.':'Cập nhật nguồn bất động sản tại '+place+', Đà Nẵng. Xem khu vực liên quan và liên hệ tư vấn khi có sản phẩm mới.';
  const categoryUrl='/'+group.category+'/';
  const crumbCategory=group.dimension==='duong'?({'nha-dat-tho-cu':'Nhà đất thổ cư','can-ho':'Căn hộ','cho-thue':'Cho thuê'})[group.category]:categoryLabel;
  const schema=collectionSchema(pathname,[{name:crumbCategory,href:categoryUrl},{name:group.dimension==='duong'?'Đường '+group.name:place,href:groupUrl(group)}],group.items.map(item=>({name:item.data.title,href:listingUrl(item.kind,item.id,item.data.transaction)})));
  const listingHighlightTags = (raw: unknown) => Array.isArray(raw)
    ? raw.map(value => typeof value === 'string' ? value : value?.label)
        .filter(value => typeof value === 'string' && value.trim())
        .map(value => value.trim().slice(0, 40)).slice(0, 3)
    : [];
  const format=new Intl.NumberFormat('vi-VN',{maximumFractionDigits:2});
  const positive=(v:unknown)=>typeof v==='number'&&Number.isFinite(v)&&v>0;
  const areaValues=group.items.map(x=>x.data.areaValue).filter(positive);
  const displayPrice=(values:number[],term:string)=>term==='ban'?ranges(values.map(v => v / 1000))+' tỷ':ranges(values)+' triệu'+(term==='cho-thue'?'/tháng':'/ngày');
  const typeName=(kind:string,type:string)=>kind==='can-ho'?'Căn hộ':type==='dat-tho-cu'?'Đất thổ cư':'Nhà riêng';
  const saleRows=group.items.filter(x=>x.data.transaction==='ban'&&positive(x.data.priceValue)&&positive(x.data.areaValue));
  const statsGroups=[...new Set(saleRows.map(x=>typeName(x.kind,x.data.propertyType)))].map(label=>{
   const rows=saleRows.filter(x=>typeName(x.kind,x.data.propertyType)===label);
   const values=rows.map(x => x.data.priceValue / x.data.areaValue).sort((a,b)=>a-b);
   const middle=Math.floor(values.length/2);
   return {label,count:values.length,values,median:values.length%2?values[middle]:(values[middle-1]+values[middle])/2};
  }).filter(x=>group.dimension==='duong'||x.count>=2);
  const types=group.category==='can-ho'?['Căn hộ']:group.category==='cho-thue'?['Căn hộ','Nhà riêng','Đất thổ cư']:['Nhà riêng','Đất thổ cư'];
  const ranges=(v:number[])=>v.length?format.format(Math.min(...v))+(Math.min(...v)===Math.max(...v)?'':' – '+format.format(Math.max(...v))):'';
  const priceGroups=(group.category==='cho-thue'?['cho-thue','cho-thue-ngay']:['ban']).map(term=>{
   const items=group.items.filter(x=>x.data.transaction===term);
   const values=items.map(x=>x.data.priceValue).filter(positive);
   return {term,values};
  }).filter(x=>x.values.length>=1);
  const dates=group.items.map(x=>x.data.date).filter(d=>d instanceof Date&&Number.isFinite(d.getTime()));
  const latestListing=group.dimension==='duong'&&dates.length
    ? new Intl.DateTimeFormat('vi-VN',{day:'2-digit',month:'2-digit',year:'numeric',timeZone:'Asia/Ho_Chi_Minh'}).format(Math.max(...dates.map(d=>d.getTime()))) : '';
  if(group.dimension==='duong'&&profile.autoPriceFaq!==false&&priceGroups.length&&
    faq.length<4 && !faq.some(f=>/\b(gia|tien thue)\b.*\b(bao nhieu|muc nao|tu may|khoang nao)\b/.test(placeKey(f.question)))){
    const subject=group.category==='cho-thue'?'thuê bất động sản':group.category==='can-ho'?'bán căn hộ':'bán nhà đất';
    const answer=priceGroups.map(({term,values})=>{
      const action=term==='ban'?'đang bán':term==='cho-thue'?'cho thuê theo tháng':'cho thuê theo ngày';
      return values.length+' tin '+action+' có giá chào '+displayPrice(values,term)+'.';
    }).join(' ');
    faq.push({question:'Giá '+subject+' trên '+place+' hiện khoảng bao nhiêu?',answer});
  }
  const sonTraParent=group.category==='nha-dat-tho-cu' && group.items.some(item=>!item.data.project && placeKey(item.data.district).replace(/^quan /,'')==='son tra');
  const nearby=groups.filter(g=>g.category===group.category&&groupUrl(g)!==groupUrl(group)&&g.items.length>0&&(g.items.some(x=>group.items.some(y=>x.id===y.id&&x.kind===y.kind))||(!group.items.length&&g.districts.some(d=>group.districts.includes(d))))).slice(0,12);
  return {projectNames,apartmentName,categoryLabel,place,profile,title,seoTitle,relatedNews,faq,description,categoryUrl,schema,format,areaValues,displayPrice,typeName,statsGroups,types,ranges,priceGroups,latestListing,sonTraParent,nearby};
}
