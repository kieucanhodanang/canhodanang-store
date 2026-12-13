import assert from 'node:assert/strict';
import { calculateBatTrach,directions } from '../src/utils/batTrach.mjs';
const sample=calculateBatTrach(1995,'nam','Tây');
assert.equal(sample.palace,'Khôn');assert.equal(sample.group,'Tây tứ mệnh');assert.equal(sample.selected.name,'Thiên y');assert.equal(sample.canChi,'Ất Hợi');assert.equal(sample.napAm,'Sơn Đầu Hỏa');assert.equal(sample.sectors.find(x=>x.direction==='Đông Bắc').name,'Sinh khí');
assert.equal(calculateBatTrach(1995,'nu').palace,'Khảm');
assert.equal(calculateBatTrach(2000,'nam').palace,'Ly');
assert.equal(calculateBatTrach(2000,'nu').palace,'Càn');
assert.equal(calculateBatTrach(2008,'nam').palace,'Khảm');
assert.equal(calculateBatTrach(1999,'nu').palace,'Cấn');
for(let y=1900;y<=2099;y++)for(const sex of ['nam','nu']){const r=calculateBatTrach(y,sex);assert.equal(r.sectors.length,8);assert.equal(r.sectors.filter(s=>s.good).length,4);assert.equal(new Set(r.sectors.map(s=>s.name)).size,8);assert.deepEqual(r.sectors.map(s=>s.direction),directions);}
for(const args of [[NaN,'nam'],[1995.5,'nam'],[1899,'nam'],[2100,'nu'],[1995,'x'],[1995,'nam','x']])assert.throws(()=>calculateBatTrach(...args));
console.log('Bat Trach calculator regression tests passed');

import {fengShuiTools} from '../src/utils/fengShuiTools.mjs';
assert.deepEqual(fengShuiTools.map(t=>t.id),['xem-huong-nha','xem-tuoi-xay-nha','huong-van-phong','huong-ban-lam-viec']);
assert.equal(new Set(fengShuiTools.map(t=>t.kind)).size,4);
assert.match(fengShuiTools.find(t=>t.kind==='office').directionLabel,/cửa chính/);
assert.match(fengShuiTools.find(t=>t.kind==='desk').directionLabel,/mặt khi ngồi/);

import {toolOffset,toolScrollY,activeToolIndex} from '../src/utils/fengShuiScroll.mjs';
assert.equal(toolOffset(58,42),116);
assert.equal(toolScrollY(1000,206,58,42),1090);
assert.equal(toolScrollY(1000,206,84,42),1064);
assert.equal(activeToolIndex([-900,-200,116,800],58,42),2);
assert.equal(activeToolIndex([-900,-200,206,800],58,42,2),2);
assert.equal(activeToolIndex([-900,-200,206,800],58,42),1);
assert.equal(activeToolIndex([-1200,-900,-200,116],58,42),3);
assert.equal(toolScrollY(100,20,84,42),0);
assert.equal(toolScrollY(1000,900,58,42,1200),1200);
