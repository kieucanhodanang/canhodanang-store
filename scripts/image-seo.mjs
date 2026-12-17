import { readdir, readFile, writeFile, stat } from 'node:fs/promises';
import { join, resolve, relative } from 'node:path';
import sharp from 'sharp';

const site = 'https://canhodanang.store';
const root = resolve('dist');
const manifest = JSON.parse(await readFile('src/data/optimized-assets.json','utf8'));
const homepage = JSON.parse(await readFile('src/data/homepage.json','utf8'));
const fallback = '/uploads/can-ho-da-nang-cap-nhat-moi-nhat.png';
const reverse = new Map();
for (const [source, variants] of Object.entries(manifest)) {
  reverse.set(source,source);
  for (const path of Object.values(variants)) reverse.set(path,source);
}
const originPath = path => reverse.get(path) || path;
const excluded = new Set([homepage.siteLogo,homepage.siteFavicon,...Object.values(homepage.floatingBanners || {}).map(b=>b?.image)]);
const decode = s => String(s||'').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>');
const escape = s => s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
const attrs = tag => Object.fromEntries([...tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map(m=>[m[1].toLowerCase(),decode(m[2]??m[3])]));
const asset = raw => {
  try {
    const u = new URL(decode(raw),site);
    if (u.origin!==site || !/^\/(?:uploads|optimized\/(?:cards|banner|social))\//.test(u.pathname) || !/\.(?:png|jpe?g|jfif|webp|avif|gif)$/i.test(u.pathname)) return null;
    const path=decodeURIComponent(u.pathname);
    const source=originPath(path);
    if(excluded.has(source)||/placeholder|(?:^|[\/_-])(?:logo|favicon|icon)(?:[\/_\-.]|$)|tu-van-vien|avatar/i.test(source))return null;
    const file=resolve(root,'.'+path);
    if(relative(root,file).startsWith('..'))return null;
    return {path,file,url:u.origin+u.pathname};
  }catch{return null}
};
const metadata = new Map();
async function info(a) {
  if(!metadata.has(a.file))metadata.set(a.file,(async()=>{
    try{if(!(await stat(a.file)).isFile())return null;const m=await sharp(a.file).metadata();return m.width&&m.height?m:null}catch{return null}
  })());
  return metadata.get(a.file);
}
const urls = new Set();
for (const name of await readdir(root)) {
  if(!/^sitemap-\d+\.xml$/.test(name))continue;
  const xml=await readFile(join(root,name),'utf8');
  for(const m of xml.matchAll(/<loc>\s*([^<]+)\s*<\/loc>/g))urls.add(decode(m[1]));
}
if(!urls.size)throw Error('Image SEO: no canonical sitemap pages found');
const rows=[], warnings=[],errors=[],counts=new Map();
let separatePhotos=0,checkedListings=0;
let imageCount=0,altMissing=0,smallOriginal=0,defaultPages=0,notVisible=0;
for(const url of urls){
  const u=new URL(url);
  if(u.origin!==site)continue;
  const path=decodeURIComponent(u.pathname);
  const file=resolve(root,'.'+(path.endsWith('/')?path+'index.html':path));
  let html;try{html=await readFile(file,'utf8')}catch{errors.push('Cannot read '+url);continue}
  const head=html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1]||'';
  const meta=[...head.matchAll(/<meta\b[^>]*>/gi)].map(m=>attrs(m[0]));
  if(meta.some(m=>m.name==='robots'&&/\bnoindex\b/i.test(m.content||'')))continue;
  const nodes = [...head.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)]
    .flatMap(m => { const doc=JSON.parse(m[1]); return doc['@graph'] || [doc]; });
  const page = nodes.find(n => n['@id'] === url+'#webpage');
  const photo = page?.primaryImageOfPage;
  const preferred=asset(photo?.contentUrl || photo?.url || meta.find(m=>m.property==='og:image')?.content);
  const socialUrl=meta.find(m=>m.property==='og:image')?.content;
  if(photo && photo.url!==socialUrl) separatePhotos++;
  if(page?.['@type']==='RealEstateListing'){
    const listing=nodes.find(n=>n['@id']===page.mainEntity?.['@id']);
    const cover=asset(Array.isArray(listing?.image) ? listing.image[0] : listing?.image);
    if(cover && await info(cover)){
      checkedListings++;
      if(preferred?.url!==cover.url || photo?.url!==photo?.contentUrl || !photo?.caption?.trim())
        errors.push(url+' listing cover and schema do not match');
    }
  }
  const alt=meta.find(m=>m.property==='og:image:alt')?.content;
  if(!alt?.trim())warnings.push(url+' missing og:image:alt');
  const body=(html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i)?.[1]||html).replace(/<(script|style|noscript|aside|footer|nav)\b[^>]*>[\s\S]*?<\/\1>/gi,'');
  const main=[...body.matchAll(/<main\b[^>]*>([\s\S]*?)<\/main>/gi)].map(m=>m[1]).join('\n')||body;
  const images=new Map(),visibleSources=new Set();
  for(const m of main.matchAll(/<img\b[^>]*>/gi)){
    const a=attrs(m[0]);const img=asset(a.src);if(!img)continue;
    if(!a.alt?.trim()){if(a.alt===undefined){altMissing++;warnings.push(url+' image missing ALT attribute: '+img.path)}continue}
    visibleSources.add(originPath(img.path));
    if(images.has(img.url))continue;
    const md=await info(img);
    if(!md){errors.push(url+' missing or invalid image '+img.path);continue}
    if(md.width>=120&&md.height>=90)images.set(img.url,img);
  }
  if(preferred){
    const source=originPath(preferred.path);
    counts.set(source,(counts.get(source)||0)+1);
    const md=await info(preferred);
    if(!md)errors.push(url+' missing or invalid preferred image '+preferred.path);
    else{
      if(photo && (photo.width!==(md.orientation>=5 ? md.pageHeight||md.height : md.width) ||
          photo.height!==(md.orientation>=5 ? md.width : md.pageHeight||md.height))) {
        errors.push(url+' primary image dimensions mismatch '+preferred.path);
      }
      const original=asset(source);const originalMeta=original?await info(original):null;
      if(originalMeta&&originalMeta.width<1200){smallOriginal++;warnings.push(url+' source preferred image below 1200px wide ('+originalMeta.width+'px): '+source)}
      if(source===fallback&&path!=='/'){defaultPages++}
      if(!visibleSources.has(source)){notVisible++;warnings.push(url+' preferred image not matched to a visible content image: '+preferred.path)}
      // Only associate preferred images with the page if the same source is actually present in HTML.
      if(visibleSources.has(source)){
        const all=[preferred,...images.values()];images.clear();for(const a of all)images.set(a.url,a);
      }
    }
  }
  const selected=[...images.values()].slice(0,1000);
  if(page?.['@type']==='RealEstateListing' && preferred && visibleSources.has(originPath(preferred.path)) &&
      selected[0]?.url!==preferred.url) errors.push(url+' primary photo must lead the image sitemap');
  if(selected.length){
    imageCount+=selected.length;
    rows.push('  <url>\n    <loc>'+escape(url)+'</loc>\n'+selected.map(a=>'    <image:image><image:loc>'+escape(a.url)+'</image:loc></image:image>').join('\n')+'\n  </url>');
  }
}
if(!rows.length)throw Error('Image SEO: no eligible image sitemap entries');
await writeFile(join(root,'sitemap-images.xml'),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n'+rows.join('\n')+'\n</urlset>\n');
const repeated=[...counts].filter(([,n])=>n>=5).sort((a,b)=>b[1]-a[1]);
console.log('Primary image verification: '+checkedListings+' listing covers checked; '+separatePhotos+' pages with distinct primary and social URLs');
console.log('Image SEO audit: '+rows.length+' pages; '+imageCount+' image associations; '+metadata.size+' assets checked; '+errors.length+' errors; '+warnings.length+' advisory warnings');
console.log('Image SEO detail: '+smallOriginal+' small source previews; '+defaultPages+' non-home default previews; '+notVisible+' preview/source matches absent; '+altMissing+' missing ALT attributes');
for(const [path,n] of repeated)console.log('Repeated preferred image ('+n+'): '+path);
for(const w of warnings)console.warn('Image SEO advisory: '+w);
for(const error of errors)console.error('Image SEO error: '+error);
if(errors.length)process.exitCode=1;
