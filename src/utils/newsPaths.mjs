// The pre-migration inventory is frozen. Never add new articles to this list.
export const legacyNewsIds = Object.freeze([
  "bach-van-vinhomes-hai-van-bay-dien-mao-pho-thuong-mai-dai-lo-hai-van-dan-lo-dien",
  "bat-dong-san-da-nang-sau-ky-hop-quoc-hoi-2026-co-hoi-va-thach-thuc",
  "cach-dinh-gia-nha-dat-da-nang-phuong-phap-tinh-gia-thuc-te-truoc-khi-xuong-tien",
  "canh-bao-lua-dao-nha-o-xa-hoi-bai-hoc-tu-cac-vu-an-va-khuyen-cao-cho-nguoi-dan-da-nang",
  "capital-square-3-khoi-cong-hang-muc-lat-4-5-ngay-17-11-2026",
  "capital-square-da-nang-88-tien-ich-2-tang-ham-va-grand-central-mall-7-tang",
  "chinh-sach-vay-von-capital-square-newtown-diamond",
  "chung-cu-hoang-anh-gia-lai-da-nang",
  "da-nang-bo-sung-30000-ty-dau-tu-cong",
  "dau-tu-can-ho-newtown-diamond-da-nang-cho-thue-dong-tien",
  "gia-ban-chuyen-nhuong-newtown-diamond-da-nang-thang-12-2026",
  "gia-nha-dat-duong-le-huu-trac-son-tra-thang-12-2026-nha-kiet-va-mat-tien",
  "gia-nha-dat-son-tra-thang-12-2026-cap-nhat-gia-ban-theo-khu-vuc-va-phan-khuc",
  "luat-nha-o-2026-cho-phep-chung-cu-cho-thue-luu-tru-nhung-dieu-can-biet",
  "m-riverside-da-nang-khi-nao-mo-ban-gia-khoi-diem-bao-nhieu",
  "madame-nguyen-thi-nga-tu-thap-108-tang-ha-noi-den-dau-an-brg-tai-da-nang",
  "mat-bang-newtown-diamond-da-nang-layout-can-ho-thiet-ke-va-cach-chon-can-dep",
  "mat-bang-sun-saphia-da-nang-vi-tri-du-an-layout-can-ho-va-thiet-ke-chi-tiet",
  "phap-ly-newtown-diamond-da-nang-kiem-tra-truoc-khi-mua",
  "so-sanh-can-ho-capital-square-2pn-3pn-dual-key",
  "sun-saphia-residence-toa-do-ven-bien-hiem-co-giua-my-khe-va-son-thuy",
  "tien-do-newtown-diamond-da-nang-thang-12-2026-can-canh-thi-cong-cau-kinh",
  "tien-do-the-legend-danang-thang-12-2026-dau-an-cong-trinh-cao-cap-ben-cau-rong",
  "tuyen-duong-sat-do-thi-da-nang-hoi-an-chu-lai-265-972-ty-dong-du-an-bat-dong-san-nao-huong-loi",
  "vinhomes-hai-van-bay-dien-mao-do-thi-nghi-duong-moi-tai-da-nang",
  "vinhomes-hai-van-bay-thang-11-2026-tien-do-3-phan-khu-va-3-945-can-du-dieu-kien-ban",
  "voucher-vinhomes-va-nhung-dieu-can-biet-khi-ap-dung-cho-hai-van-bay"
]);
export const newsCategorySlugs = Object.freeze(["phong-thuy","thi-truong","du-an","ha-tang-quy-hoach","dau-tu","phap-ly","kinh-nghiem","can-ho","tho-cu"]);
const legacy = new Set(legacyNewsIds);
export const isLegacyNews = id => legacy.has(id);
export function articleRouteCategory(entry) {
  if (isLegacyNews(entry.id)) return null;
  const category = entry.data.newsUrlCategory;
  if (!newsCategorySlugs.includes(category)) throw new Error('Tin tức mới '+entry.id+' phải có newsUrlCategory hợp lệ, cố định khi tạo bài.');
  if(category==='phong-thuy'&&entry.id==='tien-ich-ho-tro') throw new Error('Slug tien-ich-ho-tro được dành riêng cho trang công cụ phong thủy.');
  return category;
}
export function articleUrl(entry) {
  const category = articleRouteCategory(entry);
  return '/tin-tuc/' + (category ? category+'/' : '') + encodeURIComponent(entry.id) + '/';
}
