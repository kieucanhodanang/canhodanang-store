import { getCollection } from 'astro:content';
import type { APIRoute } from 'astro';
import { formatListingPrice } from '../../utils/formatListingPrice';

export const prerender = true;
export function getStaticPaths() {
  return ['mua-ban', 'cho-thue'].map(loai => ({ params: { loai } }));
}

// Only the five requested fields from published listings are exported.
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
export const GET: APIRoute = async ({ params }) => {
  const rent = params.loai === 'cho-thue';
  const collections = await Promise.all([getCollection('can-ho'),getCollection('nha-dat-tho-cu')]);
  const items = [...collections[0], ...collections[1]]
    .filter(({data:d}) => d.status === 'published' && (rent ? d.transaction === 'cho-thue' || d.transaction === 'cho-thue-ngay' : d.transaction === 'ban'))
    .sort((a,b) => (b.data.date?.getTime() ?? 0)-(a.data.date?.getTime() ?? 0) || a.id.localeCompare(b.id,'vi'));
  const rows = [['Tiêu đề','Giá','Diện tích (m²)','Phòng ngủ','Tên đường'], ...items.map(({data:d}) => [
    d.title,
    formatListingPrice(d.price,d.transaction,d.priceValue),
    d.areaValue ?? d.area ?? '',
    d.bedrooms ?? '',
    street(d.address,d.ward,d.oldWard,d.district)
  ])];
  return new Response(rows.map(row => row.map(quote).join(',')).join('\r\n')+'\r\n', {
    headers:{'Content-Type':'text/csv; charset=utf-8','X-Robots-Tag':'noindex'}
  });
};
