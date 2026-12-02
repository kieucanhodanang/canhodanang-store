import { readdir, readFile, stat } from 'node:fs/promises';
import { join, relative } from 'node:path';
const root='dist', site='https://canhodanang.store';
const warnings=[], errors=[];
const read=path=>readFile(path,'utf8');
async function walk(dir){const out=[];for(const e of await readdir(dir,{withFileTypes:true})){const p=join(dir,e.name);if(e.isDirectory())out.push(...await walk(p));else out.push(p);}return out;}
const files=await walk(root);
const html=files.filter(p=>p.endsWith('.html')&&!relative(root,p).startsWith('admin/'));
const attrs=tag=>Object.fromEntries([...tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map(m=>[m[1].toLowerCase(),m[2]??m[3]]));
const decode=s=>s.replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>');
const canonicals=new Map(), pages=new Map();
for(const file of html){
 const rel=relative(root,file).replaceAll('\\','/');
 const url=site+'/'+(rel==='index.html'?'':rel.endsWith('/index.html')?rel.slice(0,-10):rel);
 const source=await read(file);
 const head=source.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1]||'';
 if(!head){warnings.push(rel+': missing head');continue;}
 const links=[...head.matchAll(/<link\b[^>]*>/gi)].map(m=>attrs(m[0]));
 const metas=[...head.matchAll(/<meta\b[^>]*>/gi)].map(m=>attrs(m[0]));
 const canonical=links.filter(x=>x.rel?.toLowerCase()==='canonical');
 const noindex=metas.some(x=>x.name?.toLowerCase()==='robots'&&/\bnoindex\b/i.test(x.content||''));
 const excluded=rel==='404.html'||rel.startsWith('mau-giao-dien-du-an/');
 pages.set(url,{noindex,excluded});
 if(excluded||noindex)continue;
 if(canonical.length!==1||!canonical[0]?.href){warnings.push(rel+': expected exactly one canonical');}
 else {const value=decode(canonical[0].href);if(value!==url)warnings.push(rel+': canonical mismatch '+value+' expected '+url);if(canonicals.has(value))warnings.push(rel+': duplicate canonical also used by '+canonicals.get(value));canonicals.set(value,rel);}
 if(!head.match(/<title\b[^>]*>\s*[^<\s][\s\S]*?<\/title>/i))warnings.push(rel+': missing title');
 if(!metas.some(x=>x.name==='description'&&x.content?.trim()))warnings.push(rel+': missing description');
 if(!metas.some(x=>x.property==='og:image'&&x.content?.startsWith('https://')))warnings.push(rel+': missing absolute social image');
 for(const match of source.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){if(attrs(match[1]).type!=='application/ld+json')continue;try{JSON.parse(match[2]);}catch{warnings.push(rel+': invalid JSON-LD');}}
}
const sitemapFiles=files.filter(p=>/\/sitemap[^/]*\.xml$/.test(p));
const sitemapUrls=new Set();
for(const file of sitemapFiles){const xml=await read(file);if(!/<urlset\b/.test(xml))continue;for(const m of xml.matchAll(/<loc>\s*([^<]+)\s*<\/loc>/g)){const url=decode(m[1].trim());if(sitemapUrls.has(url))warnings.push('Duplicate sitemap URL '+url);sitemapUrls.add(url);const page=pages.get(url);if(!page)warnings.push('Sitemap target not found '+url);else if(page.noindex||page.excluded)warnings.push('Sitemap includes excluded page '+url);}}
if(!sitemapUrls.size)errors.push('No sitemap page URLs found');
for(const [url,page] of pages)if(!page.noindex&&!page.excluded&&!sitemapUrls.has(url))warnings.push('Indexable page missing from sitemap '+url);
try{const redirects=await read(join(root,'_redirects'));const seen=new Set();for(const line of redirects.split(/\r?\n/)){if(!line.trim()||line.startsWith('#'))continue;const [from,to,code]=line.trim().split(/\s+/);if(seen.has(from))errors.push('Duplicate redirect '+from);seen.add(from);if(code!=='301'||!to?.startsWith('/')||from===to)errors.push('Invalid redirect '+line);else if(!pages.has(site+to))errors.push('Missing redirect destination '+to);if(sitemapUrls.has(site+from))warnings.push('Legacy URL still in sitemap '+from);}}catch(e){errors.push('Cannot read redirects: '+e.message);}
console.log('SEO audit: '+html.length+' HTML pages, '+sitemapUrls.size+' sitemap URLs, '+warnings.length+' warnings, '+errors.length+' errors');
for(const warning of warnings)console.warn('SEO warning: '+warning);
for(const error of errors)console.error('SEO error: '+error);
// Report-only initially: baseline existing pages before making SEO checks blocking.
if(process.argv.includes('--strict')&&(errors.length||warnings.length))process.exitCode=1;
