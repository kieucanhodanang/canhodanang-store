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
const b=make('src/content/nha-dat-tho-cu/b.md',{});
const c=make('src/content/can-ho/c.md',{transaction:'cho-thue',priceValue:12});
const d=make('src/content/nha-dat-tho-cu/d.md',{project:'project-a'});
T.state.entries=[a,b,c,d];T.state.categoryOriginal={customLand:false,land:[],customRentals:false,rentals:[]};T.state.categoryDraft=JSON.parse(JSON.stringify(T.state.categoryOriginal));
assert.equal(T.categoryPins('land').map(r=>r.slug).join(','),'a');
assert.equal(T.eligible(d,'land'),false);
T.changeCategoryMode('land',true);T.categoryToggle(b,'land');
assert.equal(T.categoryPins('land').map(r=>r.slug).join(','),'a,b');
T.categoryMove(b,'land',0);assert.equal(T.categoryPins('land').map(r=>r.slug).join(','),'b,a');
assert.equal(b.pinned,false,'Category pin must not modify homepage');
T.changeCategoryMode('rentals',true);T.categoryToggle(c,'rentals');assert.equal(T.categoryPins('rentals')[0].slug,'c');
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
console.log('Pin manager search, category isolation, ordering and atomic save verified.');
