import raw from '../data/brand.json';
import { site } from './structuredData';
const value = raw as Record<string, unknown>;
const str = (v:unknown) => typeof v === 'string' ? v.trim() : '';
const safeUrl = (v:unknown) => {try{const u=new URL(str(v));return u.protocol==='https:'&&!u.username&&!u.password?u.href:'';}catch{return '';}};
const labels:Record<string,string>={facebook:'Facebook',youtube:'YouTube',tiktok:'TikTok',threads:'Threads',instagram:'Instagram',google:'Google Business Profile',other:'Hồ sơ khác'};
const links = (v:unknown) => {
  const seen = new Set<string>();
  return Object.entries(v && typeof v === 'object' ? v : {}).flatMap(([key, val]) => {
    if (!Object.prototype.hasOwnProperty.call(labels, key)) return [];
    // Decap list with a single string field; also accept the legacy string.
    const values = key === 'other' && Array.isArray(val) ? val : [val];
    return values.flatMap(item => {
      const url = safeUrl(item);
      if (!url || seen.has(url)) return [];
      seen.add(url);
      return [{label: labels[key], url}];
    });
  });
};
export const brandLinks=links(value.social);
export const personLinks=links(value.personSocial);
const phone=/^\+?\d{8,15}$/.test(str(value.phone))?str(value.phone):'';
const email=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(str(value.email))?str(value.email):'';
const founded=/^\d{4}$/.test(str(value.founded))&&Number(value.founded)<=new Date().getFullYear()&&Number(value.founded)>=1800?str(value.founded):'';
const photo=str(value.personImage);
export const brand={name:str(value.name)||'Căn Hộ Đà Nẵng',phone,phoneLabel:phone==='+84869437415'?'0869 437 415':phone,email,zalo:safeUrl(value.zalo),address:str(value.address),founded,personName:str(value.personName),jobTitle:str(value.jobTitle),personImage:photo.startsWith('/uploads/')&&!photo.includes('..')?photo:safeUrl(photo),bio:str(value.bio),experience:str(value.experience).match(/^(\d{1,2})(?:\s*năm)?$/i)?.[1]||'',credential:str(value.credential)};
export const organization={'@type':'Organization','@id':site+'/#organization',name:brand.name,url:site+'/',...(brand.email?{email:brand.email}:{}),...(brand.phone?{telephone:brand.phone,contactPoint:{'@type':'ContactPoint',telephone:brand.phone,contactType:'customer service',availableLanguage:'Vietnamese'}}:{}),...(brand.address?{address:{'@type':'PostalAddress',streetAddress:brand.address,addressCountry:'VN'}}:{}),...(brand.founded?{foundingDate:brand.founded}:{}),...(brandLinks.length?{sameAs:brandLinks.map(l=>l.url)}:{})};
export const person=brand.personName?{'@type':'Person','@id':site+'/#specialist',name:brand.personName,url:site+'/gioi-thieu/#chuyen-vien',...(brand.jobTitle?{jobTitle:brand.jobTitle}:{}),description:'Chuyên viên tư vấn và môi giới bất động sản tại Đà Nẵng, phụ trách nội dung và thông tin thị trường trên canhodanang.store.',...(brand.personImage?{image:new URL(brand.personImage,site).href}:{}),...(personLinks.length?{sameAs:personLinks.map(l=>l.url)}:{})}:null;
