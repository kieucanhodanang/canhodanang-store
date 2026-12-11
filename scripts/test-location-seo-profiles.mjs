import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {defaultLocationProfile,mergeLocationProfiles,locationProfilePath,locationCategories,districtRecords,flattenLocationProfiles,splitLocationProfiles} from '../src/utils/locationSeoDefaults.mjs';
const street={category:'nha-dat-tho-cu',dimension:'duong',slug:'hoang-dieu',name:'Hoàng Diệu',districts:['Hải Châu']};
const rent={...street,category:'cho-thue'};
const ward={category:'nha-dat-tho-cu',dimension:'phuong',slug:'hai-chau',name:'Hải Châu',districts:['Hải Châu']};
const old={path:locationProfilePath(street),heading:'H1 biên tập',intro:'',sections:[{heading:'Vị trí',text:'Nội dung riêng'}],faq:[{question:'Q',answer:'A'}],focusKeyword:'từ khóa riêng'};
const merged=mergeLocationProfiles({profiles:[old]},[street,rent,ward]);
assert.equal(merged.profiles.length,3);
for(const [k,v] of Object.entries(old))assert.deepEqual(merged.profiles[0][k],v);
assert.equal(merged.profiles[0].slug,'hoang-dieu');
assert.equal(merged.profiles[1].focusKeyword,'cho thuê nhà Hoàng Diệu Đà Nẵng');
assert.equal(merged.profiles[2].focusKeyword,'bán nhà Hải Châu Đà Nẵng');
assert.deepEqual(mergeLocationProfiles(merged,[street,rent,ward]),merged);
assert.throws(()=>mergeLocationProfiles({profiles:[old,old]},[street]),/duplicate/);
assert.throws(()=>mergeLocationProfiles({profiles:[{...old,slug:'wrong'}]},[street]),/slug/);
const records=JSON.parse(readFileSync('src/data/location-registry.json','utf8'));
const groups=Object.fromEntries(locationCategories.map(c=>[c,JSON.parse(readFileSync('src/data/location-seo/'+c+'.json','utf8'))]));
const data={profiles:flattenLocationProfiles(groups)};
assert.deepEqual(flattenLocationProfiles(splitLocationProfiles(data.profiles)),data.profiles);
for(const c of locationCategories)assert.equal(groups[c].quan.length,4);
assert.deepEqual(mergeLocationProfiles(data,[...records,...districtRecords]),data,'Registered pages need persisted profiles');
for(const r of [...records,...districtRecords]){
 const p=data.profiles.find(p=>p.path===locationProfilePath(r));
 assert.ok(p && p.slug===r.slug);
 for(const k of ['heading','seoTitle','seoDescription','intro','focusKeyword'])assert.equal(typeof p[k],'string',k);
 assert.ok(Array.isArray(p.secondaryKeywords));
}
console.log('Location SEO profiles: identity, categories, preservation, idempotence and registry verified');

const legacyProfiles=JSON.parse(readFileSync('src/data/location-seo.json','utf8'));
for(const p of legacyProfiles.profiles)assert.ok(data.profiles.some(n=>n.path===p.path),'Lost existing URL '+p.path);
const next=splitLocationProfiles(mergeLocationProfiles(data,[{...street,slug:'test-new-road',name:'Đường thử'}]).profiles);
assert.equal(next['nha-dat-tho-cu'].duong.length,groups['nha-dat-tho-cu'].duong.length+1);
assert.deepEqual(next['can-ho'],splitLocationProfiles(data.profiles)['can-ho']);
assert.deepEqual(next['cho-thue'],splitLocationProfiles(data.profiles)['cho-thue']);
