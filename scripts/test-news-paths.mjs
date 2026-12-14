import assert from 'node:assert/strict';
import { readdir, readFile, access } from 'node:fs/promises';
import { parse } from 'yaml';
import { articleUrl, articleRouteCategory, isLegacyNews, legacyNewsIds, newsCategorySlugs } from '../src/utils/newsPaths.mjs';

assert.equal(legacyNewsIds.length,27,'The migration inventory must never grow or shrink.');
assert.equal(new Set(legacyNewsIds).size,legacyNewsIds.length);
for(const id of legacyNewsIds){
  assert.equal(articleUrl({id,data:{category:'phong-thuy',newsUrlCategory:'phong-thuy'}}),'/tin-tuc/'+id+'/');
  assert.equal(articleRouteCategory({id,data:{}}),null);
}
for(const category of newsCategorySlugs){
  const entry={id:'fixture-news-url',data:{category,newsUrlCategory:category}};
  assert.equal(articleUrl(entry),'/tin-tuc/'+category+'/fixture-news-url/');
  assert.equal(articleUrl({...entry,data:{...entry.data,category:'thi-truong'}}),articleUrl(entry));
}
assert.throws(()=>articleUrl({id:'fixture-missing-category',data:{category:'du-an'}}),/newsUrlCategory/);
assert.throws(()=>articleUrl({id:'fixture-invalid-category',data:{newsUrlCategory:'trang'}}),/newsUrlCategory/);
const dir='src/content/bai-viet';
const files=(await readdir(dir)).filter(x=>x.endsWith('.md'));
const entries=[];
for(const file of files){
  const raw=await readFile(dir+'/'+file,'utf8');
  const header=raw.match(/^\uFEFF?---[ \t]*\r?\n([\s\S]*?)\r?\n---(?:[ \t]*\r?\n|$)/);
  assert.ok(header,file+' missing frontmatter');
  const data=parse(header[1])||{};
  if(data.status==='draft')continue;
  const id=data.slug||file.slice(0,-3);
  assert.equal(id,file.slice(0,-3),file+' unexpected slug override');
  entries.push({id,data});
}
const urls=entries.map(articleUrl);
assert.equal(new Set(urls).size,urls.length,'Duplicate article URL');
if(process.argv.includes('--dist')){
  const site='https://canhodanang.store';
  for(const entry of entries){
    const url=articleUrl(entry);
    const html=await readFile('dist'+url+'index.html','utf8');
    assert.ok(html.includes('rel="canonical"'),url+' missing canonical');
    const tags=html.match(/<link\b[^>]*>/gi)||[];
    const canonical=tags.find(x=>/\brel="canonical"/i.test(x));
    assert.ok(canonical?.includes(site+url),url+' wrong canonical: '+canonical);
    if(!isLegacyNews(entry.id)){
      await assert.rejects(access('dist/tin-tuc/'+entry.id+'/index.html'),undefined,url+' unexpected duplicate flat URL');
    }
  }
  // News hub UI regression: render HOT only on inactive feng-shui tabs,
  // and show the CMS description on the first full-width news card.
  const activeCategories=new Set(['phong-thuy',...entries.flatMap(e=>[e.data.category,...(!isLegacyNews(e.id)?[e.data.newsUrlCategory]:[])])]);
  const hubPages=[{url:'/tin-tuc/',category:null},...newsCategorySlugs.filter(c=>activeCategories.has(c)).map(category=>({category,url:entries.some(e=>isLegacyNews(e.id)&&e.id===category)?'/tin-tuc/chuyen-muc/'+category+'/':'/tin-tuc/'+category+'/'}))];
  const byId=new Map(entries.map(e=>[e.id,e]));
  for(const {url,category} of hubPages){
    const html=await readFile('dist'+url+'index.html','utf8');
    const tabs=html.match(/<nav\b[^>]*class="[^"]*\bhub-tabs\b[^"]*"[^>]*>[\s\S]*?<\/nav>/i)?.[0];
    assert.ok(tabs,url+' missing news tabs');
    const fengTab=[...tabs.matchAll(/<a\b[^>]*>[\s\S]*?<\/a>/gi)].map(m=>m[0]).find(a=>a.includes('Phong thủy'));
    assert.ok(fengTab,url+' missing feng-shui tab');
    assert.equal(/class="[^"]*\bhub-hot\b/.test(fengTab),category!=='phong-thuy',url+' wrong HOT visibility');
    assert.equal(/class="[^"]*\bhub-feng-shui\b/.test(fengTab),category!=='phong-thuy',url+' wrong HOT animation class');
    assert.equal(/aria-current="page"/.test(fengTab),category==='phong-thuy',url+' wrong active tab');
    const hero=html.match(/<article\b[^>]*class="[^"]*\bhub-hero\b[^"]*"[^>]*>[\s\S]*?<\/article>/i)?.[0];
    const hasEntries=entries.some(e=>!category||e.data.category===category);
    if(!hasEntries)continue;
    assert.ok(hero,url+' missing hero card');
    const id=hero.match(/data-hub-article="([^"]+)"/)?.[1];
    assert.ok(byId.has(id),url+' unknown hero article');
    if(byId.get(id).data.description?.trim()){
      assert.match(hero,/<h3\b[^>]*>[\s\S]*?<\/h3>\s*<p\b[^>]*>\s*\S/,url+' hero missing description after title');
    }
  }
  const heroSource=await readFile('src/components/NewsHubCard.astro','utf8');
  assert.match(heroSource,/\.hub-body p\{[^}]*-webkit-line-clamp:2/, 'News card description must be limited to two lines');
  const sitemapFiles=(await readdir('dist')).filter(x=>/^sitemap-\d+\.xml$/.test(x));
  const sitemap=(await Promise.all(sitemapFiles.map(f=>readFile('dist/'+f,'utf8')))).join('\n');
  for(const url of urls)assert.ok(sitemap.includes('<loc>'+site+url+'</loc>'),url+' not in sitemap');
}
console.log('News URL regression checks passed: '+entries.length+' published articles, '+legacyNewsIds.length+' frozen legacy IDs.');
