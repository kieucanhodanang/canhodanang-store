import { getNewsCollection } from './newsCollection';
import { isLegacyNews } from './newsPaths.mjs';
export { articleUrl, articleRouteCategory, isLegacyNews } from './newsPaths.mjs';

export const categories = [
  {slug:'phong-thuy', label:'Phong thủy', heading:'Phong Thủy Nhà Đất Và Căn Hộ', description:'Kiến thức phong thủy bất động sản: hướng nhà, hướng căn hộ, hình dáng thửa đất và cách lựa chọn không gian sống phù hợp với nhu cầu thực tế.'},
  {slug:'thi-truong', label:'Thị trường', heading:'Tin tức thị trường bất động sản Đà Nẵng', description:'Cập nhật giá nhà đất, giá căn hộ, nguồn cung và diễn biến thị trường bất động sản tại Đà Nẵng.'},
  {slug:'du-an', label:'Dự án', heading:'Tin tức dự án bất động sản Đà Nẵng', description:'Theo dõi tiến độ xây dựng, mặt bằng, chính sách bán hàng và thông tin mới của các dự án.'},
  {slug:'ha-tang-quy-hoach', label:'Hạ tầng & Quy hoạch', heading:'Hạ tầng và quy hoạch Đà Nẵng', description:'Thông tin về giao thông, quy hoạch đô thị và những thay đổi liên quan đến bất động sản.'},
  {slug:'dau-tu', label:'Phân tích & Đầu tư', heading:'Phân tích và đầu tư bất động sản Đà Nẵng', description:'Phân tích vị trí, định giá, dòng tiền cho thuê và phương án đầu tư bất động sản.'},
  {slug:'phap-ly', label:'Pháp lý & Chính sách', heading:'Pháp lý và chính sách bất động sản', description:'Cập nhật quy định về nhà ở, đất đai, tín dụng và chính sách liên quan đến giao dịch.'},
  {slug:'kinh-nghiem', label:'Kinh nghiệm mua bán', heading:'Kinh nghiệm mua bán bất động sản Đà Nẵng', description:'Kiến thức thực tế về lựa chọn, kiểm tra và giao dịch nhà đất, căn hộ.'},
  {slug:'can-ho', label:'Căn hộ Đà Nẵng', heading:'Tin tức căn hộ Đà Nẵng', description:'Thông tin về thị trường căn hộ, thiết kế, giá bán và nhu cầu sở hữu căn hộ.'},
  {slug:'tho-cu', label:'Nhà đất thổ cư', heading:'Tin tức nhà đất thổ cư Đà Nẵng', description:'Theo dõi giá nhà đất, vị trí, khu dân cư và kinh nghiệm mua bán nhà riêng, đất ở.'},
] as const;
export type NewsCategory = typeof categories[number];
export type NewsEntry = Awaited<ReturnType<typeof getNewsCollection>>[number];
export async function publishedNews() {
  return (await getNewsCollection()).filter(a=>a.data.status==='published')
    .sort((a,b)=>b.data.date.getTime()-a.data.date.getTime() || a.id.localeCompare(b.id));
}
export const categoryLabel = (slug?:string|null) => categories.find(c=>c.slug===slug)?.label || 'Tin tức';
export const activeCategories = (articles:NewsEntry[]) => categories.filter(c=>c.slug==='phong-thuy'||articles.some(a=>a.data.category===c.slug||(!isLegacyNews(a.id)&&a.data.newsUrlCategory===c.slug)));
export const categoryUrl = (slug:string, articles:NewsEntry[]) => articles.some(a=>isLegacyNews(a.id)&&a.id===slug)
  ? '/tin-tuc/chuyen-muc/'+slug+'/' : '/tin-tuc/'+slug+'/';
export const PAGE_FIRST = 8, PAGE_MORE = 5;
export const pageCount = (count:number) => 1 + Math.ceil(Math.max(0,count-PAGE_FIRST)/PAGE_MORE);
export function pageItems<T>(items:T[],page:number) {
  const start=page===1?0:PAGE_FIRST+(page-2)*PAGE_MORE;
  return items.slice(start,start+(page===1?PAGE_FIRST:PAGE_MORE));
}
export const newsPageUrl = (base:string,page:number) => page===1?base:base+'trang/'+page+'/';
export const dateLabel = (d:Date) => new Intl.DateTimeFormat('vi-VN',{day:'2-digit',month:'2-digit',year:'numeric',timeZone:'Asia/Ho_Chi_Minh'}).format(d);
export function cardAlt(alt:string|null|undefined,title:string) {
  const a=(alt||'').trim();
  return a.toLocaleLowerCase('vi')===title.trim().toLocaleLowerCase('vi')?'':a;
}

// Show the actual CMS-linked projects, primary first; never infer from article title.
export function projectCategoryLabel(entry:NewsEntry, names:Record<string,string>) {
  const label=categoryLabel(entry.data.category);
  if(entry.data.category!=='du-an')return label;
  const ids=[...new Set([entry.data.project,...(entry.data.relatedProjects||[])].filter((id):id is string=>typeof id==='string'&&id.length>0))];
  const linked=ids.map(id=>names[id]).filter(Boolean);
  if(!linked.length)return label;
  return label+': '+linked.slice(0,2).join(' · ')+(linked.length>2?' +'+(linked.length-2)+' dự án':'');
}
