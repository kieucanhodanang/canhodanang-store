import assert from 'node:assert/strict';
import {primaryImage} from '../src/utils/primaryImage.mjs';
import sharp from 'sharp';
import {mkdtemp, rm} from 'node:fs/promises';

const site='https://canhodanang.store';
const dir=await mkdtemp('public/seo-test-');
try {
  const path=dir+'/nhà 1.webp';
  await sharp({create:{width:960,height:720,channels:3,background:'#357'}}).webp().toFile(path);
  const src=path.slice('public'.length);
  const url=new URL(src,site).href;
  const expected={'@type':'ImageObject',url,contentUrl:url,width:960,height:720,caption:'Căn hộ'};
  for (const cover of [src,url]) {
    assert.deepEqual(await primaryImage(site,[{src:cover,caption:' Căn hộ '},{src:'https://example.org/share.jpg'}]),expected);
  }
  assert.deepEqual(await primaryImage(site,[{src:'/missing.jpg'},{src:'/images/property-placeholder.svg'},{src,caption:'Căn hộ'}]),expected);
  const video='https://i.ytimg.com/vi/example/hqdefault.jpg';
  assert.deepEqual(await primaryImage(site,[{src:video,caption:'Video'}]),{'@type':'ImageObject',url:video,contentUrl:video,caption:'Video'});
  assert.equal(await primaryImage(site,[{src:'javascript:alert(1)'},{src:'/uploads/%ZZ.png'},{}]),undefined);
  console.log('Primary photo selection, metadata and fallbacks verified');
} finally { await rm(dir,{recursive:true,force:true}); }
