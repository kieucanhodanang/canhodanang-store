// Stable, topic-specific share covers generated at build time.
export const covers={
  'news':{title:['Tin tức','Bất động sản'],sub:'Thị trường • Dự án • Pháp lý',icon:'news'},
  'phong-thuy':{title:['Phong thủy','Bất động sản'],sub:'Hướng nhà • Không gian sống',icon:'compass'},
  'phong-thuy-tools':{title:['Tiện ích hỗ trợ','Phong thủy'],sub:'Hướng nhà • Tuổi xây nhà • Văn phòng',icon:'compass'},
  'thi-truong':{title:['Thị trường','Bất động sản'],sub:'Giá bán • Nguồn cung • Giao dịch',icon:'chart'},
  'du-an-news':{title:['Tin tức','Dự án'],sub:'Tiến độ • Mặt bằng • Thông tin',icon:'buildings'},
  'ha-tang-quy-hoach':{title:['Hạ tầng','& Quy hoạch'],sub:'Kết nối • Phát triển đô thị',icon:'road'},
  'dau-tu':{title:['Phân tích','& Đầu tư'],sub:'Giá trị • Dòng tiền • Tích sản',icon:'chart'},
  'phap-ly':{title:['Pháp lý','& Chính sách'],sub:'Quy định • Hồ sơ • Giao dịch',icon:'document'},
  'kinh-nghiem':{title:['Kinh nghiệm','Mua bán nhà đất'],sub:'Lựa chọn • So sánh • Giao dịch',icon:'house'},
  'can-ho-news':{title:['Tin tức','Căn hộ Đà Nẵng'],sub:'Căn hộ • Tiện ích • Thị trường',icon:'buildings'},
  'tho-cu':{title:['Tin tức','Nhà đất thổ cư'],sub:'Nhà phố • Đất ở • Khu vực',icon:'house'},
  'apartments':{title:['Mua bán','Căn hộ Đà Nẵng'],sub:'Căn hộ • Dự án • Khu vực',icon:'buildings'},
  'land':{title:['Mua bán','Nhà đất Đà Nẵng'],sub:'Nhà phố • Nhà kiệt • Đất thổ cư',icon:'house'},
  'rentals':{title:['Cho thuê','Nhà & căn hộ'],sub:'Nhà nguyên căn • Căn hộ Đà Nẵng',icon:'key'},
  'projects':{title:['Dự án','Bất động sản'],sub:'Dự án đang bán tại Đà Nẵng',icon:'buildings'},
  'mortgage':{title:['Tính lãi suất','Vay mua nhà'],sub:'Vốn tự có • Khoản vay • Trả góp',icon:'chart'},
  'budget':{title:['So sánh','Theo ngân sách'],sub:'Nhà đất • Căn hộ • Đà Nẵng',icon:'chart'},
  'about':{title:['Căn Hộ Đà Nẵng','Tư vấn bất động sản'],sub:'Thông tin • Kết nối • Hỗ trợ',icon:'house'}
};
export const homepageImage='/uploads/can-ho-da-nang-cap-nhat-moi-nhat.png';
export function coverKey(path){
 const parts=String(path).split('?')[0].split('/').filter(Boolean);
 const [root,second,third]=parts;
 if(root==='tin-tuc'){
  if(second==='phong-thuy'&&third==='tien-ich-ho-tro')return 'phong-thuy-tools';
  const topic=second==='chuyen-muc'?third:second;
  if(topic==='du-an')return 'du-an-news';
  if(topic==='can-ho')return 'can-ho-news';
  if(['phong-thuy','thi-truong','ha-tang-quy-hoach','dau-tu','phap-ly','kinh-nghiem','tho-cu'].includes(topic))return topic;
  return 'news';
 }
 if(root==='can-ho')return 'apartments';
 if(root==='nha-dat-tho-cu')return 'land';
 if(root==='cho-thue')return 'rentals';
 if(root==='du-an')return 'projects';
 if(root==='cong-cu')return 'mortgage';
 if(root==='so-sanh-ngan-sach')return 'budget';
 return 'about';
}
export function topicCover(key){const c=covers[key];if(!c)throw Error('Unknown social cover '+key);return {image:'/social-covers/'+key+'.jpg',imageAlt:c.title.join(' ')+' – '+c.sub};}
export function defaultCover(path){return path==='/'?{image:homepageImage,imageAlt:'Căn Hộ Đà Nẵng'}:topicCover(coverKey(path));}
export function newsTopicCover(category){return topicCover(coverKey('/tin-tuc/'+category+'/'));}
