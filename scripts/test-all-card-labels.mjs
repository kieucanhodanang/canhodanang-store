import assert from 'node:assert/strict';
import {readdirSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {visibleHighlightTags} from '../src/utils/highlightTags.mjs';
const index=JSON.parse(readFileSync('dist/search-index.json','utf8'));
const byUrl=new Map(index.map(x=>[x.url,x]));
const decode=s=>s.replace(/&amp;/g,'&').replace(/&quot;|&#34;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>');
const files=dir=>readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(join(dir,e.name)):e.name==='index.html'?[join(dir,e.name)]:[]);
let count=0,tagged=0,project=0,sidebar=0,compact=0;
for(const file of files('dist')){
 const html=readFileSync(file,'utf8');
 for(const m of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)){
  const cls=m[1].match(/\bclass="([^"]*)"/)?.[1]?.split(/\s+/)||[];
  if(!cls.some(x=>['cnd-property-card','home-card','category-recommended-card'].includes(x)))continue;
  const url=m[1].match(/\bhref="([^"]*)"/)?.[1];
  const x=byUrl.get(decode(url||''));
  if(!x)continue;
  count++;
  if(cls.includes('home-card'))project++;
  if(cls.includes('category-recommended-card'))sidebar++;
  const isSidebar=cls.includes('category-recommended-card');
  const isCompact=cls.includes('cnd-property-card--compact');
  if(isSidebar||isCompact){
   if(isCompact)compact++;
   for(const marker of ['listing-highlight-labels','home-card-featured-badge','home-card-video-badge','home-card-status-badges','listing-posted-date','listing-meta-icons','cnd-card-address']){
    assert.ok(!m[2].includes(marker),file+' unexpected small-card '+marker+' '+url);
   }
   const summaryClass=isSidebar?'category-sidebar-price':'cnd-compact-summary';
   const summary=m[2].match(new RegExp('<(?:small|p)\\b[^>]*class="[^"]*\\b'+summaryClass+'\\b[^"]*"[^>]*>([\\s\\S]*?)<\\/(?:small|p)>'))?.[1];
   assert.ok(summary!==undefined,file+' missing small-card summary '+url);
   const summaryText=decode(summary).trim();
   if(x.priceText)assert.ok(summaryText.includes(x.priceText),file+' small-card price '+url);
   if(x.area!=null&&Number.isFinite(Number(x.area))&&Number(x.area)>0){
    const expectedArea=Number(x.area).toLocaleString('vi-VN',{maximumFractionDigits:3})+' m²';
    assert.ok(summaryText.includes(expectedArea),file+' small-card area '+url);
   }
   continue;
  }
  const tags=visibleHighlightTags(x.highlightTags);
  const block=m[2].match(/<div\b[^>]*class="listing-highlight-labels"[^>]*>([\s\S]*?)<\/div>/)?.[1];
  assert.equal(Boolean(block),tags.length>0,file+' tags '+url);
  if(tags.length){tagged++;const actual=[...block.matchAll(/<span\b[^>]*>([\s\S]*?)<\/span>/g)].map(y=>decode(y[1]));assert.deepEqual(actual,tags,file+' exact tags '+url);}
  assert.equal(m[2].includes('class="home-card-video-badge"'),Boolean(x.hasVideo),file+' video '+url);
  if(m[2].includes('class="home-card-featured-badge"')&&x.hasVideo)assert.ok(m[2].indexOf('class="home-card-featured-badge"')<m[2].indexOf('class="home-card-video-badge"'),file+' status order '+url);
 }
}
assert.ok(count>0&&tagged>0&&project>0&&sidebar>0&&compact>0,'Missing listing-card coverage');
console.log('Verified '+count+' listing cards, '+tagged+' tagged cards, '+project+' project cards, '+sidebar+' sidebar cards and '+compact+' compact cards without labels');
