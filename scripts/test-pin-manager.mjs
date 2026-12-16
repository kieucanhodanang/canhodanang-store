import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {parse} from 'yaml';
const html=readFileSync('public/admin/quan-ly-ghim.html','utf8');
const source=html.match(/<script>\s*([\s\S]*?)<\/script>/)?.[1];
assert.ok(source,'Missing pin manager script');
class Node {
 constructor(){this.value='';this.style={};this.children=[];this.dataset={};this.classList={add(){},remove(){}};}
 append(...xs){this.children.push(...xs);}
 replaceChildren(...xs){this.children=xs;}
 addEventListener(){}
 setAttribute(){}
}
const nodes=new Map();
const document={getElementById(id){if(!nodes.has(id))nodes.set(id,new Node());return nodes.get(id);},createElement(){return new Node();},createTextNode(s){return s;},querySelectorAll(){return [];}};
const window={addEventListener(){},confirm(){return true;},jsyaml:{load:parse}};
const context={window,document,console};
const injected=source.replace('  render(); load();','  globalThis.test={state,record,eligible,categoryPins,categoryToggle,categoryMove,changeCategoryMode,matchSearch,rowFor,groups,hasChanges,saveAll,render,setGitHub(fn){gh=fn;}};');
assert.notEqual(injected,source);
vm.runInNewContext(readFileSync('public/admin/title-search.js','utf8'),context);
vm.runInNewContext(injected,context);
const T=context.test;
const make=(path,fields)=>T.record(path,{title:'Nhà kiệt Trần Cao Vân',status:'published',listingStatus:'available',transaction:'ban',price:'2,69 tỷ',priceValue:2690,area:'44.5',ward:'Thanh Khê',district:'Thanh Khê',address:'K814 Trần Cao Vân',...fields},'---\ntitle: Nhà\nfeatured: false\n---\nNội dung');
const a=make('src/content/nha-dat-tho-cu/a.md',{featured:true,featuredOrder:1});
const b=make('src/content/nha-dat-tho-cu/b.md',{featured:true,featuredOrder:2});
const c=make('src/content/can-ho/c.md',{featured:true,featuredOrder:1,transaction:'cho-thue',priceValue:12});
const d=make('src/content/nha-dat-tho-cu/d.md',{featured:true,project:'project-a'});
const plain=make('src/content/nha-dat-tho-cu/plain.md',{featured:false});
T.state.entries=[a,b,c,d,plain];T.state.categoryOriginal={customLand:false,land:[],customRentals:false,rentals:[]};T.state.categoryDraft=JSON.parse(JSON.stringify(T.state.categoryOriginal));
assert.equal(T.categoryPins('land').map(r=>r.slug).join(','),'a,b');
assert.equal(T.eligible(d,'land'),false);
T.changeCategoryMode('land',true);T.categoryToggle(plain,'land');assert.equal(T.state.categoryDraft.land.length,2);
assert.equal(T.categoryPins('land').map(r=>r.slug).join(','),'a,b');
T.categoryMove(b,'land',0);assert.equal(T.categoryPins('land').map(r=>r.slug).join(','),'b,a');
assert.equal(b.pinned,true,'Category pin must not modify homepage');
T.changeCategoryMode('rentals',true);assert.equal(T.categoryPins('rentals')[0].slug,'c');
assert.equal(T.hasChanges(),true);
T.state.mode='home';T.state.query='nha kiet tran cao van 44,5';
assert.equal(T.matchSearch(a),false);
T.state.query='tran cao van';
assert.equal(T.matchSearch(a),true);
T.state.query='';document.getElementById('price-filter').value='sale:0:3000';assert.equal(T.matchSearch(a),true);assert.equal(T.matchSearch(c),false);document.getElementById('price-filter').value='';
T.rowFor(a,T.groups.find(g=>g.id==='nha-ban'),1); // exercise pinned row rendering
// Mock GitHub transport: category-only save must not rewrite listing files.
const calls=[];T.state.token='test';T.state.head='a'.repeat(40);
T.setGitHub(async(path,options)=>{calls.push([path,options]);if(path.startsWith('/git/ref/heads/'))return {object:{sha:T.state.head}};if(path.startsWith('/git/commits/'))return {tree:{sha:'tree'}};if(path==='/git/trees')return {sha:'new-tree'};if(path==='/git/commits')return {sha:'b'.repeat(40)};if(path.startsWith('/git/refs/heads/'))return {};throw Error(path);});
await T.saveAll();
const payload=JSON.parse(calls.find(x=>x[0]==='/git/trees')[1].body);
assert.equal(payload.tree.length,1);assert.equal(payload.tree[0].path,'src/data/category-pins.json');
const saved=JSON.parse(payload.tree[0].content);assert.equal(saved.land[0].house,'b');assert.equal(saved.rentals[0].apartment,'c');
assert.equal(T.hasChanges(),false);
const cms=parse(readFileSync('public/admin/config.yml','utf8'),{maxAliasCount:1000});
const fields=cms.collections.find(c=>c.name==='ghim-danh-muc').files[0].fields;
for(const key of ['apartments','land','rentals','news']){
  const list=fields.find(f=>f.name===key);
  assert.equal(list.max,key==='news'?10:6);
  for(const relation of list.fields){
    assert(relation.filters.some(f=>f.field==='featured'&&f.values.includes(true)));
    assert(relation.filters.some(f=>f.field==='status'&&f.values.includes('published')));
  }
}
const {newsPinPool}=await import('../src/utils/newsPins.mjs');
const posts=['a','b','draft','plain','legacy'].map(id=>({id,data:{status:id==='draft'?'draft':'published',featured:['a','b','draft'].includes(id),newsHubFeatured:id==='legacy'}}));
assert.deepEqual(newsPinPool(posts,{}).map(p=>p.id),['legacy','a','b']);
assert.deepEqual(newsPinPool(posts,{customNews:true,news:['b','draft','gone','plain','a'].map(article=>({article}))}).map(p=>p.id),['b','a']);
assert.deepEqual(newsPinPool(posts,{customNews:true}),[]);
console.log('Pin manager search, category isolation, ordering and atomic save verified.');
