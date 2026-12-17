import assert from 'node:assert/strict';
import { listingNewsScore,selectListingNews } from '../src/utils/listingNews.mjs';
const listing={address:'Kiệt 266 Hoàng Diệu',district:'Hải Châu',ward:'Hòa Cường'};
const published={status:'published'};
for(const category of ['phong-thuy','du-an','thi-truong','ha-tang-quy-hoach','dau-tu','phap-ly','kinh-nghiem','can-ho','tho-cu']){
  assert.equal(listingNewsScore(listing,{...published,category,relatedStreets:['Đường Hoàng Diệu']}),100);
}
assert.equal(listingNewsScore(listing,{...published,relatedStreets:['Hoàng Diệu'],relatedDistricts:['Quận Hải Châu']}),100);
assert.equal(listingNewsScore(listing,{...published,relatedStreets:['Hoàng Diệu'],relatedDistricts:['Sơn Trà']}),0);
assert.equal(listingNewsScore(listing,{...published,relatedWards:['Hòa Cường']}),0);
assert.equal(listingNewsScore(listing,{...published,focusKeyword:'bán nhà Hoàng Diệu Đà Nẵng'}),70);
assert.equal(listingNewsScore(listing,{...published,secondaryKeywords:['nhà Hoàng Diệu']}),60);
assert.equal(listingNewsScore(listing,{...published,title:'Đường Hoàng Diệu khác biệt'}),80);
assert.equal(listingNewsScore(listing,{...published,title:'Đường Hoàng Diệuabc'}),0);
assert.equal(listingNewsScore(listing,{status:'draft',relatedStreets:['Hoàng Diệu']}),0);
assert.equal(listingNewsScore({project:'monarchy'},{...published,relatedProjects:['monarchy']}),120);
assert.equal(listingNewsScore({address:'Trần Hưng Đạo',district:'Sơn Trà'},{...published,relatedStreets:['Hoàng Diệu']}),0);
const entry=(id,data)=>({id,data:{...published,date:'2026-12-13',...data}});
const entries=[entry('a',{title:'Nhà Hoàng Diệu'}),entry('b',{relatedStreets:['Hoàng Diệu'],category:'phong-thuy'}),entry('c',{relatedStreets:['Lê Hữu Trác']}),entry('d',{relatedStreets:['Hoàng Diệu'],status:'draft'})];
assert.deepEqual(selectListingNews(listing,entries).map(x=>x.id),['b','a']);
assert.deepEqual(selectListingNews(listing,entries,1).map(x=>x.id),['b']);
console.log('Listing related news matching passed');
