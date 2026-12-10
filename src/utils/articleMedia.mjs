/* Shared article image and publication checks. */
function imageSource(value) {
  const s = String(value || '').trim();
  if (s === '/images/property-placeholder.svg') return '';
  if (/^\/(?!\/)[^\s<>"']+$/.test(s) && !s.includes('..')) return s;
  try { const u = new URL(s); if (u.protocol === 'https:' && !u.username && !u.password) return s; } catch {}
  return '';
}
function markdownImages(body) {
  let fence = '';
  const source = String(body || '').replace(/<!--[\s\S]*?-->/g,'').split(/\r?\n/).filter(line=>{
    const m=line.match(/^\s{0,3}(\x60{3,}|~{3,})/);
    if(m){if(!fence)fence=m[1];else if(m[1][0]===fence[0]&&m[1].length>=fence.length)fence='';return false;}
    return !fence && !/^(?: {4}|\t)/.test(line);
  }).join('\n').replace(/(\x60+)[^\n]*?\1/g,'');
  const refs=new Map();
  for(const m of source.matchAll(/^\s{0,3}\[([^\]\n]+)\]:\s*(?:<([^>\n]+)>|(\S+))/gm))refs.set(m[1].trim().toLowerCase(),m[2]||m[3]);
  const images=[];
  const re=/(?<!\\)!\[((?:\\.|[^\]\\])*)\]\(\s*(?:<([^>\n]+)>|((?:\\.|[^()\s]|\([^()\n]*\))+))(?:\s+(?:"[^"]*"|'[^']*'|\([^)]*\)))?\s*\)|(?<!\\)!\[([^\]\n]*)\](?:\[([^\]\n]*)\])?|<img\b[^>]*>/gi;
  for(const m of source.matchAll(re)){
    let src='',alt='';
    if(m[1]!==undefined){src=m[2]||m[3];alt=m[1];}
    else if(m[4]!==undefined){alt=m[4];src=refs.get((m[5]||alt).trim().toLowerCase())||'';}
    else{
      const attr=name=>{const x=m[0].match(new RegExp('\\s'+name+'\\s*=\\s*(?:"([^"]*)"|\\x27([^\\x27]*)\\x27|([^\\s>]+))','i'));return x?(x[1]??x[2]??x[3]??''):'';};
      src=attr('src');alt=attr('alt');
    }
    src=imageSource(String(src||'').replace(/\\([()])/g,'$1'));
    if(src)images.push({src,alt:String(alt||'').trim()});
  }
  return images;
}
function articleImages(data,body){
  if(data.contentMode==='builder'&&Array.isArray(data.contentBlocks)&&data.contentBlocks.length)return data.contentBlocks.filter(b=>b&&['image','two_columns'].includes(b.type)&&imageSource(b.image)).map(b=>({src:imageSource(b.image),alt:String(b.imageAlt||b.heading||'').trim()}));
  return markdownImages(body);
}
function sameImage(a,b){
  if(!a||!b)return false;
  if(a===b)return true;
  try{return new URL(a,'https://canhodanang.store').href===new URL(b,'https://canhodanang.store').href;}catch{return false;}
}
function youtubeThumbnail(raw){
  try{
    const u=new URL(String(raw||'').trim());
    if(u.protocol!=='https:')return '';
    const host=u.hostname.toLowerCase();
    const id=host==='youtu.be'?u.pathname.split('/').filter(Boolean)[0]:['youtube.com','www.youtube.com','m.youtube.com','youtube-nocookie.com','www.youtube-nocookie.com'].includes(host)?(u.searchParams.get('v')||(u.pathname.match(/^\/(?:shorts|embed|live)\/([A-Za-z0-9_-]{11})\/?$/)||[])[1]):'';
    return /^[A-Za-z0-9_-]{11}$/.test(id||'')?'https://i.ytimg.com/vi/'+id+'/hqdefault.jpg':'';
  }catch{return '';}
}
function articleCover(data,body){
  const images=articleImages(data,body);
  const selected=imageSource(data.originalCoverImage!==undefined?data.originalCoverImage:data.image);
  const video=youtubeThumbnail(data.contentVideoUrl);
  const src=video||selected||images[0]?.src||'';
  const alt=(video?String(data.originalCoverAlt||data.imageAlt||'').trim()||'Video: '+data.title:selected?String(data.imageAlt||'').trim():images[0]?.alt)||data.title||'';
  return {src,alt,showCover:!!selected&&!images.some(x=>sameImage(x.src,selected)),hasMedia:!!src};
}
function slugifyTitle(s){return String(s||'').toLowerCase().replace(/đ/g,'d').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');}
function publicationProblems(collection,data,slug){
  const seo=['title','description','seoTitle','focusKeyword','secondaryKeywords','seoDescription'];
  const required={'can-ho':seo,'nha-dat-tho-cu':seo,'du-an':[...seo,'slug','location','image'],'bai-viet':[...seo,'date']}[collection];
  if(!required)return [];
  const labels={title:'Tiêu đề',description:'Mô tả ngắn',seoTitle:'SEO Title',focusKeyword:'Từ khóa SEO chính',secondaryKeywords:'Từ khóa SEO phụ',faq:'Câu hỏi thường gặp (FAQ)',seoDescription:'Meta Description',slug:'Slug dự án',location:'Vị trí dự án',image:'Ảnh đại diện',date:'Ngày đăng'};
  const present=k=>k==='secondaryKeywords'?Array.isArray(data[k])&&data[k].some(x=>typeof x==='string'&&x.trim()):k==='date'?!!data.date&&Number.isFinite(new Date(data.date).getTime()):k==='image'?!!imageSource(data.image):typeof data[k]==='string'&&!!data[k].trim();
  const problems=required.filter(k=>!present(k)).map(k=>labels[k]);
  // FAQ is optional. If a question was added, it must have both fields.
  if(data.faq!=null&&(!Array.isArray(data.faq)||data.faq.some(x=>!x||typeof x.question!=='string'||!x.question.trim()||typeof x.answer!=='string'||!x.answer.trim())))problems.push(labels.faq+' (đã thêm câu hỏi thì cần đủ câu hỏi và câu trả lời; nếu không dùng, xóa dòng trống)');
  // Reject copied browser blob IDs disguised as same-site image URLs.
  const invalidPreview = /!\[[^\]\n]*\]\(\s*<?(?:blob:|(?:https?:\/\/(?:www\.)?canhodanang\.store)?\/(?:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(?=[>)\s?#]|$))/i;
  if(invalidPreview.test(String(data.body||'')))problems.push('Ảnh trong nội dung dùng URL xem trước tạm thời. Chọn lại ảnh từ thư viện để lấy đường dẫn /uploads/ hợp lệ.');
  if(collection==='bai-viet'&&!articleCover(data,data.body).hasMedia)problems.push('Ảnh đại diện hoặc ít nhất một ảnh trong nội dung (hoặc video YouTube hợp lệ)');
  const actual=String(slug||'').trim();
  if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(actual))problems.push('Đường dẫn URL (slug) chưa hợp lệ');
  else if(collection==='du-an'&&actual!==String(data.slug||'').trim())problems.push('Slug đã lưu ('+actual+') khác slug dự án hiện tại ('+String(data.slug||'')+'). Hãy tạo lại bản nháp với slug đúng; không đổi URL bài đã công khai');
  else if(collection!=='du-an'&&data.cmsGeneratedSlug){
    const expected=String(data.cmsGeneratedSlug);
    const validSuffix=actual.startsWith(expected+'-')&&/^\d+$/.test(actual.slice(expected.length+1));
    if(actual!==expected&&!validSuffix)problems.push('Slug đã lưu khác slug hệ thống. Giữ nguyên URL bài đã công khai.');
  }
  else if(collection!=='du-an'){
    const expected=slugifyTitle(data.title);
    if(/^(?:draft|untitled|ban-nhap|bai-moi|new|test|chua-co-tieu-de)(?:-\d+)?$/.test(actual)||(expected&&expected!==actual&&expected.startsWith(actual+'-')&&actual.length<expected.length*0.55))problems.push('Slug có dấu hiệu lấy từ bản nháp đầu tiên ('+actual+'). Hãy kiểm tra và tạo bản nháp mới nếu cần');
  }
  return problems;
}

export {imageSource,markdownImages,articleImages,articleCover,sameImage,youtubeThumbnail,publicationProblems};
