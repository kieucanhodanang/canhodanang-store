import { getNewsCollection } from '../../utils/newsCollection';
import { getCollection } from 'astro:content';
import type { APIRoute } from 'astro';
import { formatListingPrice } from '../../utils/formatListingPrice';
import { listingUrl } from '../../utils/listingUrl';

export const prerender = true;
export function getStaticPaths() {
  return ['mua-ban', 'cho-thue', 'tin-tuc'].map(loai => ({ params: { loai } }));
}

// Export only selected public fields from published content.
// Preserve the public price wording, and leave unknown values blank.
function street(address: unknown, ward: unknown, oldWard: unknown, district: unknown): string {
  const normalize = (v: unknown) => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase().trim().replace(/^(phuong|xa|quan|huyen)\s+/,'');
  let value = String(address ?? '').split(/[,;\n]/)[0].trim();
  value = value.replace(/\s+\((?:phường|xã|quận|huyện)[^)]*\)\s*$/i,'').replace(/\s+(?:phường|xã|quận|huyện|thành phố)\s+.+$/i,'').trim();
  value = value.replace(/^(?:đường|mặt tiền đường|mặt tiền)\s+/i,'').replace(/^(?:kiệt|hẻm|ngõ)\s+(?:K?\d+(?:\/\d+)*\s+)?(?:đường\s+)?/i,'').replace(/^\d+[A-Za-z]?(?:\/\d+[A-Za-z]?)*\s+(?:đường\s+)?/i,'').trim();
  const key = normalize(value);
  if (!key || [ward,oldWard,district,'Đà Nẵng'].some(v => v && normalize(v)===key) || /^(phuong|xa|quan|huyen|khu|toa|can|lo|du an|gan|thanh pho)\b/.test(key) || !/\p{L}/u.test(value)) return '';
  return value;
}
const quote = (v: unknown) => '"' + String(v ?? '').replace(/\r?\n/g,' ').replace(/"/g,'""') + '"';
// Use the CMS numeric price (million VND) where reliable; normalize sale prices to billion VND.
function salePrice(price: unknown, priceMillion: number | null | undefined): number | string {
  const raw = String(price ?? '').trim();
  if (!raw || /^(liên hệ|lien he|thỏa thuận|thoả thuận|thoa thuan|đang cập nhật)$/i.test(raw)) return raw || 'Liên hệ';
  // A range, per-m² quote, or non-VND quote must not be mistaken for a single total.
  if (/[/–—]|\s-\s|\b(?:usd|eur)\b|\$/i.test(raw)) return raw;
  const match = raw.match(/^(\d+(?:[.,]\d+)?)\s*(tỷ|tỉ|ty|triệu|trieu)(?:\s*(?:đồng|vnđ|vnd))?$/i);
  if (match) {
    const n = Number(match[1].replace(',', '.'));
    return /^(?:tỷ|tỉ|ty)$/i.test(match[2]) ? n : n / 1000;
  }
  if (typeof priceMillion === 'number' && Number.isFinite(priceMillion) && priceMillion > 0) return priceMillion / 1000;
  return raw.replace(/\s+(?:tỷ|tỉ)\s*$/i,'');
}
const dateFormat = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'});
const dateText = (date: Date | null | undefined) => date instanceof Date && Number.isFinite(date.getTime()) ? dateFormat.format(date) : '';
const districtText = (v: unknown) => String(v ?? '').trim().replace(/^(?:quận|huyện)\s+/i,'');
const csvResponse = (rows: unknown[][]) => new Response(rows.map(row => row.map(quote).join(',')).join('\r\n')+'\r\n', {
  headers:{'Content-Type':'text/csv; charset=utf-8','X-Robots-Tag':'noindex'}
});
export const GET: APIRoute = async ({ params }) => {
  if (params.loai === 'tin-tuc') {
    const projectNames = new Map((await getCollection('du-an')).filter(({data}) => data.status === 'published').map(({id,data}) => [id,data.title]));
    const articles = (await getNewsCollection()).filter(({data:d}) => d.status === 'published')
      .sort((a,b) => (b.data.date?.getTime() ?? 0)-(a.data.date?.getTime() ?? 0) || a.id.localeCompare(b.id,'vi'));
    return csvResponse([['Tiêu đề','Ngày đăng','Link bài viết','Thuộc dự án'], ...articles.map(({id,data:d}) => [
      d.title, dateText(d.date), 'https://canhodanang.store/tin-tuc/' + encodeURIComponent(id) + '/',
      [...new Set([d.project, ...(d.relatedProjects ?? [])].flatMap(key => key && projectNames.has(key) ? [projectNames.get(key)!] : []))].join('; ')
    ])]);
  }
  const rent = params.loai === 'cho-thue';
  const collections = await Promise.all([getCollection('can-ho'),getCollection('nha-dat-tho-cu')]);
  const items = [...collections[0].map(item => ({...item, kind:'can-ho'})), ...collections[1].map(item => ({...item, kind:'nha-dat-tho-cu'}))]
    .filter(({data:d}) => d.status === 'published' && (rent ? d.transaction === 'cho-thue' || d.transaction === 'cho-thue-ngay' : d.transaction === 'ban'))
    .sort((a,b) => (b.data.date?.getTime() ?? 0)-(a.data.date?.getTime() ?? 0) || a.id.localeCompare(b.id,'vi'));
  const rows = [['Tiêu đề',rent ? 'Giá thuê' : 'Giá (tỷ đồng)','Diện tích (m²)','Phòng ngủ','Tên đường','Quận cũ','Ngày đăng','Link bài viết'], ...items.map(({id,kind,data:d}) => [
    d.title,
    rent ? formatListingPrice(d.price,d.transaction,d.priceValue) : salePrice(d.price,d.priceValue),
    d.areaValue ?? d.area ?? '',
    d.bedrooms ?? '',
    street(d.address,d.ward,d.oldWard,d.district),
    districtText(d.district),
    dateText(d.date),
    'https://canhodanang.store' + listingUrl(kind,id,d.transaction)
  ])];
  return csvResponse(rows);
};
