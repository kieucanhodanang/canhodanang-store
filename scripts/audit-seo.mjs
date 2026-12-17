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

const schemaCounts=new Map();
const schemaIssues=[];
const nonempty=v=>typeof v==='string'&&v.trim().length>0;
const types=n=>Array.isArray(n['@type'])?n['@type']:[n['@type']].filter(Boolean);
const asArray=v=>Array.isArray(v)?v:v?[v]:[];
const localAsset=async(raw,rel,label)=>{
 try{
  const u=new URL(decode(raw),site);
  if(u.origin!==site)return;
  const p=join(root,decodeURIComponent(u.pathname).replace(/^\/+/,''));
  if(!(await stat(p)).isFile())throw Error('not a file');
 }catch{schemaIssues.push(rel+': missing or invalid '+label+' '+raw);}
};
function auditSchema(documents,rel,url){
 const nodes=[],definitions=new Map(),refs=new Set();
 const issue=message=>schemaIssues.push(rel+': '+message);
 function visit(n){
  if(Array.isArray(n)){n.forEach(visit);return;}
  if(!n||typeof n!=='object')return;
  const t=types(n);
  if(t.length){nodes.push(n);for(const type of t)schemaCounts.set(type,(schemaCounts.get(type)||0)+1);}
  if(nonempty(n['@id'])){
   const id=n['@id'];
   if(Object.keys(n).some(k=>!['@id','@context'].includes(k))){
    if(definitions.has(id))issue('duplicate Schema definition '+id);
    definitions.set(id,n);
   }else refs.add(id);
  }
  for(const [k,v] of Object.entries(n))if(k!=='@context')visit(v);
 }
 documents.forEach(visit);
 if(!nodes.length){issue('missing structured data');return;}
 for(const ref of refs){
  if((ref.startsWith(url+'#')||ref===site+'/#organization'||ref===site+'/#website'||ref===site+'/#specialist')&&!definitions.has(ref))issue('unresolved Schema reference '+ref);
 }
 for(const n of nodes){
  const t=types(n),label=t.join('/')+(n['@id']?' '+n['@id']:'');
  const requireFields=(...fields)=>{for(const k of fields)if(n[k]===undefined||n[k]===null||n[k]===''||(Array.isArray(n[k])&&!n[k].length))issue(label+' missing '+k);};
  if(t.some(x=>['WebPage','CollectionPage','RealEstateListing','AboutPage','ContactPage'].includes(x))){
   requireFields('@id','url','name','isPartOf');
   if(n.url&&n.url!==url)issue(label+' URL differs from canonical');
  }
  if(t.includes('RealEstateListing'))requireFields('mainEntity','breadcrumb');
  if(t.includes('Organization')||t.includes('Person')||t.includes('WebSite'))requireFields('@id','name','url');
  if(t.includes('BreadcrumbList')||t.includes('ItemList')){
   if(!Array.isArray(n.itemListElement))issue(label+' missing itemListElement array');
   else{
    const items=n.itemListElement;
    if(t.includes('BreadcrumbList')&&items.length<2)issue(label+' needs at least two breadcrumb items');
    if(n.numberOfItems!==undefined&&n.numberOfItems!==items.length)issue(label+' numberOfItems differs from actual list');
    items.forEach((item,i)=>{
     if(item.position!==i+1)issue(label+' invalid position '+(i+1));
     if(t.includes('BreadcrumbList')&&(!nonempty(item.name)||!item.item))issue(label+' incomplete breadcrumb '+(i+1));
    });
   }
  }
  if(t.includes('Offer')){
   requireFields('price','priceCurrency','availability','itemOffered');
   if(n.price!==undefined&&(!Number.isFinite(Number(n.price))||Number(n.price)<=0))issue(label+' invalid price');
   if(n.priceCurrency&&n.priceCurrency!=='VND')issue(label+' unexpected currency');
   if(String(n.businessFunction||'').endsWith('#LeaseOut')){
    const q=n.priceSpecification?.referenceQuantity;
    if(!q||!['DAY','MON'].includes(q.unitCode))issue(label+' missing rental price period');
    if(n.priceSpecification&&Number(n.priceSpecification.price)!==Number(n.price))issue(label+' rental price mismatch');
   }
  }
  if(t.some(x=>['Article','BlogPosting','NewsArticle'].includes(x))){
   requireFields('headline','datePublished','publisher','author','image');
   for(const key of ['datePublished','dateModified'])if(n[key]&&Number.isNaN(Date.parse(n[key])))issue(label+' invalid '+key);
  }
  if(t.includes('FAQPage')){
   requireFields('mainEntity');
   for(const q of asArray(n.mainEntity))if(!types(q).includes('Question')||!nonempty(q.name)||!nonempty(q.acceptedAnswer?.text))issue(label+' incomplete question or answer');
  }
 }
}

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
 const documents=[];
 for(const match of source.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){if(attrs(match[1]).type!=='application/ld+json')continue;try{documents.push(JSON.parse(match[2]));}catch{warnings.push(rel+': invalid JSON-LD');}}
 auditSchema(documents,rel,url);
 for(const tag of metas.filter(x=>['og:image','og:image:secure_url'].includes(x.property)||x.name==='twitter:image')){
  if(tag.content)await localAsset(tag.content,rel,tag.property||tag.name);
 }
 const og=metas.find(x=>x.property==='og:image')?.content;
 if (og) {
  if(!metas.some(x=>x.name?.toLowerCase()==='robots'&&/max-image-preview:\s*large/i.test(x.content||''))) warnings.push(rel+': missing max-image-preview:large');
  const nodes=documents.flatMap(doc=>doc['@graph']||[doc]);
  const pageNode=nodes.find(n=>n['@id']===url+'#webpage');
  const primary=pageNode?.primaryImageOfPage?.url;
  const photo=pageNode?.primaryImageOfPage;
  if(pageNode && (!primary || photo['@type']!=='ImageObject' || photo.contentUrl!==primary || !nonempty(photo.caption)))
    schemaIssues.push(rel+': incomplete primaryImageOfPage');
  const entity=nodes.find(n=>n['@id'] && n['@id']===pageNode?.mainEntity?.['@id']);
  const first=asArray(entity?.image)[0];
  if(pageNode?.['@type']==='RealEstateListing' && typeof first==='string' && !/placeholder|\.svg$/i.test(first) && primary!==first)
    schemaIssues.push(rel+': primary photo differs from listing cover');
  if(primary) await localAsset(primary,rel,'primaryImageOfPage');
 }
 const twitter=metas.find(x=>x.name==='twitter:image')?.content;
 if(og&&twitter&&og!==twitter)schemaIssues.push(rel+': social preview URLs differ');
}
const sitemapFiles=files.filter(p=>/\/sitemap[^/]*\.xml$/.test(p)&&!p.endsWith('/sitemap-images.xml'));
const sitemapUrls=new Set();
for(const file of sitemapFiles){const xml=await read(file);if(!/<urlset\b/.test(xml))continue;for(const m of xml.matchAll(/<loc>\s*([^<]+)\s*<\/loc>/g)){const url=decode(m[1].trim());if(sitemapUrls.has(url))warnings.push('Duplicate sitemap URL '+url);sitemapUrls.add(url);const page=pages.get(url);if(!page)warnings.push('Sitemap target not found '+url);else if(page.noindex||page.excluded)warnings.push('Sitemap includes excluded page '+url);}}
if(!sitemapUrls.size)errors.push('No sitemap page URLs found');
for(const [url,page] of pages)if(!page.noindex&&!page.excluded&&!sitemapUrls.has(url))warnings.push('Indexable page missing from sitemap '+url);
try{const redirects=await read(join(root,'_redirects'));const seen=new Set();for(const line of redirects.split(/\r?\n/)){if(!line.trim()||line.startsWith('#'))continue;const [from,to,code]=line.trim().split(/\s+/);if(seen.has(from))errors.push('Duplicate redirect '+from);seen.add(from);if(code!=='301'||!to?.startsWith('/')||from===to)errors.push('Invalid redirect '+line);else if(!pages.has(site+to))errors.push('Missing redirect destination '+to);if(sitemapUrls.has(site+from))warnings.push('Legacy URL still in sitemap '+from);}}catch(e){errors.push('Cannot read redirects: '+e.message);}
console.log('SEO audit: '+html.length+' HTML pages, '+sitemapUrls.size+' sitemap URLs, '+warnings.length+' warnings, '+errors.length+' errors');
for(const warning of warnings)console.warn('SEO warning: '+warning);
for(const error of errors)console.error('SEO error: '+error);
console.log('Schema audit: '+schemaIssues.length+' findings; types: '+JSON.stringify(Object.fromEntries([...schemaCounts].sort())));
for(const issue of schemaIssues)console.warn('Schema finding: '+issue);
// Report-only initially: baseline existing pages before making SEO checks blocking.
if(process.argv.includes('--strict')&&(errors.length||warnings.length||schemaIssues.length))process.exitCode=1;
