import assert from 'node:assert/strict';
import {matchesAlley,roadHtml,meters} from '../src/utils/streetGuide.mjs';
import {readFileSync} from 'node:fs';
import {parse} from 'yaml';
const cms=parse(readFileSync('public/admin/config.yml','utf8'),{maxAliasCount:1000});
for(const file of cms.collections.find(c=>c.name==='seo-khu-vuc').files){
  for(const group of file.fields.filter(f=>['quan','phuong','duong'].includes(f.name))){
    const keys=group.fields.map(f=>f.name);
    for(const key of ['road','roadBlocks','market','alleys','nearbyRoads','autoPriceFaq'])assert.equal(keys.includes(key),group.name==='duong');
    for(const key of ['path','slug','sections','faq','image'])assert(keys.includes(key));
  }
}
assert.equal(meters('450'),'450 m');
assert.equal(meters('5,5'),'5,5 m');
assert.equal(meters('3.5–5'),'3,5–5 m');
for(const s of ['5 m','1 km','3 m mỗi bên',''])assert.equal(meters(s),s);
const data={title:'Nhà kiệt 88 Lương Thế Vinh, Đà Nẵng'};
assert(matchesAlley(data,'88','Lương Thế Vinh'));
assert(!matchesAlley(data,'8','Lương Thế Vinh'));
assert(!matchesAlley(data,'88','Hoàng Diệu'));
assert(!matchesAlley({address:'Kiệt 88/1 Lương Thế Vinh'},'88','Lương Thế Vinh'));
assert.match(roadHtml('| A | B |\n|---|---|\n| a | b |'),/<table>/);
assert.doesNotMatch(roadHtml('<script>alert(1)</script>\n\n[x](javascript:alert(1))'),/script|alert/);
console.log('Street fields, Markdown and alley matching passed');
