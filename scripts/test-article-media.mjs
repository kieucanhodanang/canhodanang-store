import assert from 'node:assert/strict';
import {articleCover,markdownImages,publicationProblems} from '../src/utils/articleMedia.mjs';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
const img='/uploads/test.webp', second='/uploads/second.jpg';
const body='## H2\n\n![Mặt bằng]('+img+' "Title")\n\n![Ảnh hai]('+second+')';
assert.deepEqual(markdownImages(body).map(x=>x.src),[img,second]);
assert.equal(articleCover({title:'Tin'},body).src,img);
assert.equal(articleCover({title:'Tin'},body).showCover,false);
assert.equal(articleCover({title:'Tin',image:img},body).showCover,false);
assert.equal(articleCover({title:'Tin',image:'/uploads/cover.webp'},body).showCover,true);
assert.equal(articleCover({title:'Tin',image:'/images/property-placeholder.svg'},body).src,img);
assert.equal(articleCover({title:'Tin',contentVideoUrl:'https://youtu.be/xZl8TLpygZs'},'').hasMedia,true);
assert.equal(articleCover({title:'Tin'},'No image').hasMedia,false);
assert.equal(markdownImages('\x60\x60\x60md\n![fake](/uploads/fake.png)\n\x60\x60\x60\n'+body)[0].src,img);
assert.equal(markdownImages('![alt][a]\n\n[a]: /uploads/ref.png')[0].src,'/uploads/ref.png');
assert.equal(markdownImages('<img src="/uploads/html.jpg" alt="HTML">')[0].alt,'HTML');
assert.equal(articleCover({title:'Tin',contentMode:'builder',contentBlocks:[{type:'image',image:img}]},'').src,img);
const data={title:'Tin thử',description:'Desc',seoTitle:'SEO',focusKeyword:'Từ khóa',secondaryKeywords:['phụ'],faq:[{question:'Q',answer:'A'}],seoDescription:'Meta',date:'2026-12-04',body};
assert.deepEqual(publicationProblems('bai-viet',data,'tin-thu'),[]);
assert.ok(publicationProblems('bai-viet',{...data,body:''},'tin-thu').some(s=>s.includes('Ảnh đại diện')));
assert.ok(publicationProblems('bai-viet',{...data,seoTitle:''},'tin-thu').includes('SEO Title'));
assert.ok(publicationProblems('du-an',{...data,slug:'du-an-moi',location:'Đà Nẵng',image:img},'ban-nhap').some(s=>s.includes('khác slug')));
const ctx={window:{},URL};vm.runInNewContext(await readFile('public/admin/article-media.js','utf8'),ctx);
assert.equal(ctx.window.CNDArticleMedia.articleCover({title:'Tin'},body).src,img);
assert.equal(ctx.window.CNDArticleMedia.publicationProblems('bai-viet',data,'tin-thu').length,0);
// All collections may publish without FAQ, but incomplete entries remain invalid.
const browserProblems=ctx.window.CNDArticleMedia.publicationProblems;
for(const collection of ['can-ho','nha-dat-tho-cu','du-an','bai-viet']){
  const slug=collection==='du-an'?'du-an-moi':'tin-thu';
  const base={...data,...(collection==='du-an'?{slug,location:'Đà Nẵng',image:img}:{})};
  for(const faq of [undefined,null,[]]){
    const input={...base,faq};
    assert.deepEqual(publicationProblems(collection,input,slug),[]);
    assert.equal(browserProblems(collection,input,slug).length,0);
  }
  for(const faq of [[{question:'Q',answer:''}],[{question:'',answer:'A'}],[null]]){
    const input={...base,faq};
    assert.ok(publicationProblems(collection,input,slug).some(s=>s.includes('FAQ')));
    assert.ok(browserProblems(collection,input,slug).some(s=>s.includes('FAQ')));
  }
  assert.ok(browserProblems(collection,{...base,faq:[],seoTitle:''},slug).includes('SEO Title'));
}
// Simulate the Decap optional-section control to check which groups it can hide.
let control;
const cmsCtx={window:{CMS:{registerWidget:(name,value)=>{if(name==='cnd-optional-sections')control=value;}},h:()=>null,createClass:spec=>spec},location:{hash:'#/collections/test/new'},document:{documentElement:{classList:{toggle(){},remove(){}}},querySelectorAll:()=>[]},URL};
vm.runInNewContext(await readFile('public/admin/optional-sections.js','utf8'),cmsCtx);
assert.ok(control);
for(const [kind,defaults,optional] of [
  ['can-ho',['seoTitle','seoDescription','focusKeyword','secondaryKeywords','faq','suitableAudience'],['ogImage','priceHistory','marketPrices']],
  ['nha-dat-tho-cu',['seoTitle','seoDescription','focusKeyword','secondaryKeywords','faq','suitableAudience'],['ogImage','priceHistory','marketPrices']],
  ['bai-viet',['articleAuthor','seoTitle','seoDescription','focusKeyword','secondaryKeywords','faq','project','relatedProjects','sidebarCategories','sidebarPinOrder'],['ogImage']]
]){
  const all=[...defaults,...optional];
  const children=all.map(name=>({name,querySelector:()=>({htmlFor:name+'-field-test'}),classList:{add(){},remove(){}}}));
  const own={parentElement:{children},classList:{remove(){}}};
  const entry={get:key=>key==='collection'?kind:key==='data'?{get:()=>undefined}:undefined};
  const instance={...control,props:{getEntry:()=>entry},node:{closest:()=>own},manual:new Map(),hidden:new Set(),state:{groups:[],active:[],chosen:''},setState(next){Object.assign(this.state,next);}};
  instance.tick();
  const hidden=[...instance.hidden].map(el=>el.name);
  for(const key of defaults)assert.ok(!hidden.includes(key),kind+' default hidden: '+key);
  for(const key of optional)assert.ok(hidden.includes(key),kind+' optional visible: '+key);
}
console.log('Article media, optional FAQ and CMS default field tests passed.');


 // Regression: Decap 3.19 draft media payload contains a raw browser File
 // in payload.file AND the repository path on payload itself.
 let markdownControl;
 const testURL = class extends URL {
   static createObjectURL() { return 'blob:local-test'; }
   static revokeObjectURL() {}
 };
 const markdownCtx = {URL:testURL,window:{
   URL:testURL,location:{origin:'https://canhodanang.store'},
   CMS:{registerWidget:(name,value)=>{if(name==='markdown-gfm')markdownControl=value;}},
   h:()=>null,createClass:spec=>spec
 }};
 vm.runInNewContext(await readFile('public/admin/markdown-widget.js','utf8'),markdownCtx);
 assert.ok(markdownControl);
 const testFile={name:'tien-do.webp',type:'image/webp',size:123,lastModified:1};
 const testMedia={id:'123',name:testFile.name,path:'public/uploads/tien-do.webp',file:testFile,draft:true,displayURL:'blob:decap'};
 const actionCases=[
   [{type:'ADD_DRAFT_ENTRY_MEDIA_FILE',payload:testMedia},true],
   [{type:'MEDIA_PERSIST_SUCCESS',payload:{file:{...testMedia,draft:false}}},true],
   [{type:'MEDIA_PERSIST_FAILURE',payload:{file:testMedia}},false],
   [undefined,false],
   [{type:'ADD_DRAFT_ENTRY_MEDIA_FILE',payload:{get:key=>testMedia[key]}},true],
 ];
 for(const [result,ok] of actionCases){
   const nodes=new Map();
   const panel={querySelector(key){
     if(!nodes.has(key))nodes.set(key,{value:'',textContent:'',hidden:false,disabled:false,setAttribute(k,v){this[k]=v;},getAttribute(k){return this[k];},removeAttribute(k){delete this[k];},focus(){}});
     return nodes.get(key);
   }};
   const instance={...markdownControl,props:{field:{},onPersistMedia:async()=>result},panel};
   instance.getInitialState();
   await instance.uploadImage(testFile);
   assert.equal(panel.querySelector('[data-cnd-url]').value,ok?'/uploads/tien-do.webp':'');
   assert.equal(instance.uploading,false);
   if(ok){
     assert.equal(panel.querySelector('[data-cnd-preview]').src,'blob:local-test');
     instance.source={value:''};
     instance.insertImage();
     assert.match(panel.querySelector('[data-cnd-status]').textContent,/chỉ cần nhập ALT/);
   }
 }
 console.log('Markdown media regression tests passed.');

 // Regression: uploaded image may already be registered in the draft even when
 // the Decap persist callback returns no action.
 {
   const nodes=new Map();
   const panel={querySelector(key){
     if(!nodes.has(key))nodes.set(key,{value:'',textContent:'',hidden:false,disabled:false,setAttribute(k,v){this[k]=v;},getAttribute(k){return this[k];},removeAttribute(k){delete this[k];},focus(){}});
     return nodes.get(key);
   }};
   let draftFiles=[];
   const instance={...markdownControl,props:{field:{},getEntry:()=>({get:key=>key==='mediaFiles'?{toArray:()=>draftFiles}:undefined}),onPersistMedia:async file=>{draftFiles=[{id:'new-media',name:file.name,path:'public/uploads/'+file.name,file}];}},panel};
   instance.getInitialState();
   await instance.uploadImage(testFile);
   assert.equal(panel.querySelector('[data-cnd-url]').value,'/uploads/tien-do.webp');
   instance.setImagePath('https://canhodanang.store/237a9db4-9459-41f0-823d-ad1867c31437');
   assert.equal(panel.querySelector('[data-cnd-url]').value,'');
   instance.setImagePath('https://canhodanang.store/uploads/tien-do.webp');
   assert.equal(panel.querySelector('[data-cnd-url]').value,'/uploads/tien-do.webp');
   instance.setImagePath('public/uploads/anh tien do.jpg');
   assert.equal(panel.querySelector('[data-cnd-url]').value,'/uploads/anh%20tien%20do.jpg');
 }
 const brokenBody='![ALT](https://canhodanang.store/237a9db4-9459-41f0-823d-ad1867c31437)';
 for(const check of [publicationProblems,browserProblems]){
   assert.ok(check('bai-viet',{...data,body:brokenBody},'tin-thu').some(s=>s.includes('URL xem trước')));
   assert.ok(check('bai-viet',{...data,body:'![ALT](blob:https://canhodanang.store/abc)'},'tin-thu').some(s=>s.includes('URL xem trước')));
 }
 console.log('Draft state fallback and temporary URL rejection tests passed.');


// Gallery uses the real published file list, independently of Decap's preview URL.
{
  const nodes=new Map();
  function element(){
    return {value:'',textContent:'',hidden:true,children:[],style:{},setAttribute(k,v){this[k]=v;},getAttribute(k){return this[k];},removeAttribute(k){delete this[k];},focus(){},append(...items){this.children.push(...items);},replaceChildren(...items){this.children=items;}};
  }
  const doc={createElement:()=>element()};
  const panel={querySelector(key){if(!nodes.has(key))nodes.set(key,{...element(),ownerDocument:doc});return nodes.get(key);}};
  markdownCtx.window.fetch=async()=>({ok:true,json:async()=>[
    {name:'tien-do-legend.jpg',path:'/uploads/tien-do-legend.jpg'},
    {name:'bluehouse.webp',path:'/uploads/bluehouse.webp'},
    {name:'bad.jpg',path:'https://canhodanang.store/237a9db4-9459-41f0-823d-ad1867c31437'}
  ]});
  const instance={...markdownControl,props:{field:{}},panel};
  instance.getInitialState();
  await instance.openGallery();
  assert.equal(instance.galleryItems.length,2);
  panel.querySelector('[data-cnd-gallery-search]').value='legend';
  instance.renderGallery();
  const list=panel.querySelector('[data-cnd-gallery-list]');
  assert.equal(list.children.length,1);
  list.children[0].onclick();
  assert.equal(panel.querySelector('[data-cnd-url]').value,'/uploads/tien-do-legend.jpg');
  assert.equal(panel.querySelector('[data-cnd-gallery]').hidden,true);
  assert.equal(panel.querySelector('[data-cnd-alt]').value,'tien do legend');
  instance.source={value:'Intro',focus(){},setRangeText(t,a,b){this.value=this.value.slice(0,a)+t+this.value.slice(b);},dispatchEvent(){}};
  instance.frame={contentWindow:{Event:class{}}};
  instance.insertOriginalValue='Intro';
  instance.insertRange=[5,5];
  instance.insertImage();
  assert.match(instance.source.value,/!\[tien do legend\]\(\/uploads\/tien-do-legend\.jpg\)/);
}
console.log('Real-file gallery selection and insertion regression passed.');


// New URL policy must never regenerate a previously saved filename.
{
  const slugCtx={window:{}};
  vm.runInNewContext(await readFile('public/admin/slug-policy.js','utf8'),slugCtx);
  const policy=slugCtx.window.CNDSlugPolicy;
  const map=values=>({get:key=>values[key],set:(key,value)=>map({...values,[key]:value})});
  const entry=(collection,values,newRecord=true,slug='')=>map({collection,data:map(values),newRecord,slug});
  const rental={title:'Cho thuê nhà 2 tầng mặt tiền Ngô Quyền Sơn Trà 100m² 4PN giá 15 triệu/tháng',transaction:'cho-thue'};
  assert.equal(policy.autoSlug('nha-dat-tho-cu',rental),'mat-tien-ngo-quyen-son-tra-100m2-4pn');
  assert.equal(policy.autoSlug('can-ho',{title:'Cho thuê căn hộ Masteri Rivera Danang 2PN tầng 15',transaction:'cho-thue'}),'masteri-rivera-danang-2pn-tang-15');
  assert.equal(policy.autoSlug('nha-dat-tho-cu',{title:'Bán nhà kiệt Hoàng Diệu 3 tầng giá 6,4 tỷ',transaction:'ban'}),'ban-nha-kiet-hoang-dieu-3-tang');
  assert.equal(policy.autoSlug('du-an',{title:'Dự án Capital Square Đà Nẵng'}),'capital-square');
  assert.equal(policy.autoSlug('bai-viet',{title:'Metro Đà Nẵng Hội An Chu Lai'}),'metro-da-nang-hoi-an-chu-lai');
  assert.equal(policy.prepareEntry(entry('nha-dat-tho-cu',rental)).get('cmsGeneratedSlug'),'mat-tien-ngo-quyen-son-tra-100m2-4pn');
  assert.equal(policy.prepareEntry(entry('nha-dat-tho-cu',{...rental,customSlug:'ngo-quyen-4pn'})).get('cmsGeneratedSlug'),'ngo-quyen-4pn');
  assert.equal(policy.prepareEntry(entry('du-an',{title:'Capital Square Đà Nẵng'})).get('slug'),'capital-square');
  const old=entry('nha-dat-tho-cu',{...rental,title:'Tiêu đề mới'},false,'cho-thue-nha-ngo-quyen');
  assert.equal(policy.prepareEntry(old),old.get('data'));
  assert.throws(()=>policy.prepareEntry(entry('nha-dat-tho-cu',{...rental,customSlug:'url-khac'},false,'cho-thue-nha-ngo-quyen')),/cố định/);
  assert.throws(()=>policy.prepareEntry(entry('du-an',{slug:'url-khac'},false,'capital-square')),/cố định/);
  assert.throws(()=>policy.prepareEntry(entry('bai-viet',{title:'Bài mới'})),/chưa hợp lệ/);
  assert.throws(()=>policy.prepareEntry(entry('bai-viet',{title:'Đất nở hậu là gì'})),/Chọn danh mục/);
  const newsNew=policy.prepareEntry(entry('bai-viet',{title:'Đất nở hậu là gì',category:'phong-thuy'}));
  assert.equal(newsNew.get('newsUrlCategory'),'phong-thuy');
  assert.equal(newsNew.get('cmsGeneratedSlug'),'dat-no-hau-la-gi');
  const oldNews=entry('bai-viet',{title:'Bài cũ',category:'du-an'},false,'bai-cu');
  assert.equal(policy.prepareEntry(oldNews),oldNews.get('data'));
  const editedNews=entry('bai-viet',{title:'Đất nở hậu',category:'kinh-nghiem',newsUrlCategory:'phong-thuy'},false,'dat-no-hau-la-gi');
  assert.equal(policy.prepareEntry(editedNews).get('newsUrlCategory'),'phong-thuy');
  for(const check of [publicationProblems,browserProblems]){
    const input={...data,title:'Tin thử rất dài với nhiều thông tin bổ sung',cmsGeneratedSlug:'tin-thu'};
    assert.deepEqual(Array.from(check('bai-viet',input,'tin-thu')),[]);
    assert.deepEqual(Array.from(check('bai-viet',input,'tin-thu-1')),[]);
    assert.ok(check('bai-viet',input,'url-khac').some(s=>s.includes('slug hệ thống')));
  }
}
console.log('CMS new slug and existing URL regression tests passed.');
