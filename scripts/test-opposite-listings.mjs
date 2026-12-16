import assert from 'node:assert/strict';
import {readFileSync, readdirSync, existsSync} from 'node:fs';
import {join} from 'node:path';
import {oppositeScope,matchesOpposite} from '../src/utils/oppositeListings.mjs';

const kind='nha-dat-tho-cu';
const active={transaction:'cho-thue',status:'published',listingStatus:'available',address:'Kiệt 266 Hoàng Diệu',ward:'Hòa Cường',district:'Hải Châu'};
const test=(scope,data={},k=kind)=>matchesOpposite(scope,{kind:k,data:{...active,...data}});
const road=oppositeScope({group:{category:kind,dimension:'duong',slug:'hoang-dieu',name:'Hoàng Diệu'}});
assert(test(road));
assert(test(road,{transaction:'cho-thue-ngay',district:'Thanh Khê'}));
for(const fields of [{status:'draft'},{listingStatus:'closed'},{listingStatus:'reserved'},{listingStatus:'paused'},{address:'Hoàng Diệu 2'},{transaction:'ban'}])assert(!test(road,fields));
const ward=oppositeScope({group:{category:'cho-thue',dimension:'phuong',slug:'hoa-cuong'}});
assert(test(ward,{transaction:'ban',ward:'Phường Hòa Cường'}));
assert(!test(ward,{transaction:'ban',ward:'An Hải',oldWard:'Hòa Cường'}));
const project=oppositeScope({kind:'can-ho',data:{transaction:'ban',project:'monarchy'}});
assert(test(project,{project:'monarchy',address:'Khác'},'can-ho'));
assert(!test(project,{project:'other'},'can-ho'));
const detail=oppositeScope({kind,data:active});
assert(test(detail,{transaction:'ban',address:'Hoàng Diệu'}));
assert(!test(detail,{transaction:'ban',address:'Núi Thành'}));
assert(!test(detail,{transaction:'ban',project:'other'}));
assert(!test(oppositeScope({kind,data:{transaction:'ban'}})));
if(process.argv.includes('--dist')){
  let sales=0,rentals=0,projects=0,links=0;
  function visit(dir){
    for(const f of readdirSync(dir,{withFileTypes:true})){
      const path=join(dir,f.name);
      if(f.isDirectory()){visit(path);continue;}
      if(f.name!=='index.html')continue;
      const html=readFileSync(path,'utf8');
      for(const m of html.matchAll(/<section\b[^>]*data-opposite="([^"]+)"[^>]*>([\s\S]*?)<\/section>/g)){
        const rent=m[1]==='cho-thue';
        rent?rentals++:sales++;
        const cards=[...m[2].matchAll(/<a\b[^>]*class="cnd-property-card [^"]*"[^>]*>/g)];
        assert(cards.length>=1&&cards.length<=3,path);
        for(const card of cards)assert.equal(card[0].includes('href="/cho-thue/'),rent,path);
        for(const [,href] of m[2].matchAll(/<a\b[^>]*href="(\/[^"]*)"/g)){
          const [pathname,anchor]=href.split('#');
          const file=join('dist',decodeURIComponent(pathname),'index.html');
          assert(existsSync(file),path+' → '+href);
          if(anchor)assert(readFileSync(file,'utf8').includes('id="'+anchor+'"'),href);
          links++;
        }
      }
      for(const [,grid] of html.matchAll(/<div\b[^>]*data-listing-grid[^>]*>([\s\S]*?)<\/section>/g)){
        const cards=[...grid.matchAll(/<a\b[^>]*data-listing-card[^>]*>/g)];
        assert.equal(cards.filter(c=>!/\shidden\b/.test(c[0])).length,Math.min(3,cards.length),path);
        projects++;
      }
    }
  }
  visit('dist');
  console.log('Opposite sections and project grids checked:',{sales,rentals,projects,links});
}
