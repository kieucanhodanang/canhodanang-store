import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const window={};
vm.runInNewContext(readFileSync('public/admin/title-search.js','utf8'),{window});
const {matches,label,newest}=window.CndTitleSearch;
assert(matches('Bán nhà Kiệt 266 Hoàng Diệu','HOÀNG DIỆU'));
assert(matches('Bán nhà Kiệt 266 Hoàng Diệu','hoang dieu'));
assert(!matches('Hoàng Văn Diệu','hoàng diệu'));
assert(!matches('Hoàng Diêu','Hoàng Diệu'));
assert(!matches('Mỹ Khê 17','Mỹ Khê 1'));
assert(!matches('2PN','1PN'));
assert(!matches('Diệu Hoàng','Hoàng Diệu'));
assert(!matches('Bán nhà','---'));
assert.deepEqual([{id:1,date:'2026-12-10',updatedAt:'2026-12-17'},{id:2,date:'2026-12-11'},{id:3},{id:4,date:'2026-12-11T08:00:00'}].sort(newest).map(x=>x.id),[4,2,1,3]);
assert.equal(label('2026-12-16T01:35:00Z'),'Ngày tạo 16/12/2026 · 08:35');
assert.equal(label('2026-12-16'),'Ngày tạo 16/12/2026');
assert.equal(window.CndTitleSearch.badge({status:'draft'}),'Bản nháp');
assert.equal(window.CndTitleSearch.badge({status:'published'}),'Công khai');
assert.equal(label(null),'Chưa có ngày tạo');
for(const file of ['title-search-dialog.js','title-search.js'])new vm.Script(readFileSync('public/admin/'+file,'utf8'));
for(const file of ['quan-ly-ghim.html','quan-ly-seo.html'])new vm.Script(readFileSync('public/admin/'+file,'utf8').match(/<script>\s*([\s\S]*?)<\/script>/)[1]);
console.log('Exact CMS titles, dates and sorting verified.');

 // Simulate login at #/ without navigation, then workflow, editor and logout.
{
  const events={},nodes=new Map(),location={hash:'#/'};
  let observe,link=null;
  const make=()=>({hidden:false,addEventListener(event,handler){this[event]=handler;},setAttribute(){},remove(){this.isConnected=false;}});
  const document={
    body:{},createElement:make,querySelector(){return link;},
    getElementById(id){if(!nodes.has(id))nodes.set(id,make());return nodes.get(id);},
    addEventListener(event,fn){events[event]=fn;}
  };
  const win={CndTitleSearch:window.CndTitleSearch,addEventListener(event,fn){events[event]=fn;}};
  vm.runInNewContext(readFileSync('public/admin/title-search-dialog.js','utf8'),{
    window:win,document,location,requestAnimationFrame:fn=>fn(),
    MutationObserver:class{constructor(fn){observe=fn;}observe(){}}
  });
  const button=nodes.get('cnd-search-open');
  assert.equal(button.hidden,true);
  link={closest:()=>null,insertAdjacentElement(_,el){this.nextElementSibling=el;el.isConnected=true;}};
  observe();
  assert.equal(button.hidden,false);
  assert.equal(link.nextElementSibling.textContent,'Tìm kiếm');
  assert.equal(link.nextElementSibling.click,button.click);
  link=null;location.hash='#/collections/can-ho/entries/test';events.hashchange();
  assert.equal(button.hidden,false);
  location.hash='#/';events.hashchange();
  assert.equal(button.hidden,true);
}
