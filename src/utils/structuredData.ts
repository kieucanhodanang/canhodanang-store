export const site = 'https://canhodanang.store';
export function canonicalPath(path: string) {
  return new URL(path.endsWith('/') ? path : path + '/', site).href;
}
export function collectionSchema(path: string, crumbs: { name: string; href: string }[], items: { name: string; href: string }[]) {
  const url = canonicalPath(path);
  const breadcrumb = { '@type': 'BreadcrumbList', '@id': url + '#breadcrumb', itemListElement: [{name:'Trang chủ',href:'/'}, ...crumbs].map((c,index)=>({'@type':'ListItem',position:index+1,name:c.name,item:canonicalPath(c.href)})) };
  const itemList = { '@type': 'ItemList', '@id': url + '#list', numberOfItems: items.length, itemListElement: items.map((item,index)=>({'@type':'ListItem',position:index+1,name:item.name,url:canonicalPath(item.href)})) };
  return { page: { '@type': 'CollectionPage', breadcrumb: {'@id':breadcrumb['@id']}, mainEntity: {'@id':itemList['@id']} }, nodes: [breadcrumb,itemList] };
}
export function listingOffer(data: { price?: string | null; priceValue?: number | null; transaction?: string | null; listingStatus?: string | null }, url: string, entityId: string) {
  const value = data.priceValue;
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0 || data.listingStatus !== 'available') return undefined;
  const raw = String(data.price || '').trim().toLowerCase();
  if (!raw || /liên hệ|thỏa thuận|thoả thuận|usd|\$|–|—|\s-\s/.test(raw)) return undefined;
  const rental = data.transaction === 'cho-thue' || data.transaction === 'cho-thue-ngay';
  const day = data.transaction === 'cho-thue-ngay';
  if (rental && !(day ? /(?:\/\s*ngày|mỗi ngày|một ngày)/ : /(?:\/\s*tháng|mỗi tháng|một tháng)/).test(raw)) return undefined;
  const match = raw.match(/^(\d+(?:[.,]\d+)?)\s*(tỷ|tỉ|triệu|nghìn|ngàn)?(?:\s*(?:\/\s*(?:ngày|tháng)|mỗi (?:ngày|tháng)|một (?:ngày|tháng)))?$/);
  if (!match) return undefined;
  const number = Number(match[1].replace(',', '.'));
  const unit = match[2];
  const normalized = unit === 'tỷ' || unit === 'tỉ' ? number * 1000 : unit === 'nghìn' || unit === 'ngàn' ? number / 1000 : number;
  // A bare sale price may be displayed as billions by formatListingPrice; allow only a matching CMS value.
  const matches = Math.abs(normalized - value) < 0.00001 || (!unit && !rental && Math.abs(number * 1000 - value) < 0.00001);
  if (!matches || (rental && !unit)) return undefined;
  const price = Math.round(value * 1000000);
  return { '@type':'Offer','@id':url+'#offer',url,price,priceCurrency:'VND',availability:'https://schema.org/InStock',
    businessFunction: rental ? 'http://purl.org/goodrelations/v1#LeaseOut' : 'http://purl.org/goodrelations/v1#Sell',
    itemOffered:{'@id':entityId},
    ...(rental ? {priceSpecification:{'@type':'UnitPriceSpecification',price,priceCurrency:'VND',referenceQuantity:{'@type':'QuantitativeValue',value:1,unitCode:day?'DAY':'MON',unitText:day?'ngày':'tháng'}}}: {})
  };
}
