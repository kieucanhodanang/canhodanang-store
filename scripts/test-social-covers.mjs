import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { covers, coverKey, defaultCover, homepageImage } from '../src/utils/socialCovers.mjs';
assert.equal(coverKey('/tin-tuc/phong-thuy/tien-ich-ho-tro/'),'phong-thuy-tools');
assert.equal(coverKey('/tin-tuc/phong-thuy/trang/2/'),'phong-thuy');
assert.equal(coverKey('/tin-tuc/chuyen-muc/du-an/'),'du-an-news');
assert.equal(defaultCover('/').image,homepageImage);
for(const key of Object.keys(covers)){const file='dist/social-covers/'+key+'.jpg';const meta=await sharp(file).metadata();assert.equal(meta.width,1200);assert.equal(meta.height,630);assert.equal(meta.format,'jpeg');}
const origin='https://canhodanang.store';
const tag=(html,prop)=>[...html.matchAll(/<meta\b[^>]*>/g)].map(x=>x[0]).find(x=>x.includes('property="'+prop+'"'))?.match(/content="([^"]+)"/)?.[1];
for(const [path,key] of [['tin-tuc/phong-thuy','phong-thuy'],['tin-tuc/phong-thuy/tien-ich-ho-tro','phong-thuy-tools'],['cong-cu/tinh-lai-suat-vay-mua-nha','mortgage'],['so-sanh-ngan-sach','budget']]){const html=await readFile('dist/'+path+'/index.html','utf8');assert.equal(tag(html,'og:image'),origin+'/social-covers/'+key+'.jpg',path);}
async function walk(dir){for(const e of await readdir(dir,{withFileTypes:true})){const path=join(dir,e.name);if(e.isDirectory()){await walk(path);continue;}if(e.name!=='index.html'||path==='dist/index.html')continue;const html=await readFile(path,'utf8');const image=tag(html,'og:image');if(!image)continue;assert.notEqual(image,origin+homepageImage,path+' unexpectedly uses homepage default');assert.notEqual(image,origin+'/optimized/social/'+homepageImage.split('/').at(-1)+'.jpg',path+' unexpectedly uses optimized homepage default');}}
await walk('dist');
console.log('Social cover dimensions, route mapping and homepage fallback checks passed.');
