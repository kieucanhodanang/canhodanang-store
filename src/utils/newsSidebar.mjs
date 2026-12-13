import { placeKey } from './streetName.mjs';
const list=v=>Array.isArray(v)?v:[];
const ids=d=>[d.project,...list(d.relatedProjects)].filter(Boolean);
const order=['nha-dat-tho-cu','can-ho','cho-thue'];
const projectArticle=d=>d.category==='du-an'||ids(d).length>0;
export function newsSidebarPlan(data) {
  const categories=order.filter(c=>list(data.relatedLocationCategories).includes(c));
  // Explicit CMS choices are authoritative for cross-topic articles.
  if(data.category==='du-an'||(!categories.length&&projectArticle(data)))return {categories:[],projects:true,news:'projects'};
  if(categories.length)return {categories,projects:categories.includes('can-ho'),news:null};
  return {categories:[],projects:false,news:'context'};
}
const rank=v=>Number(v)>0?Number(v):999999;
const newest=(a,b)=>Number(new Date(b.data.date||0))-Number(new Date(a.data.date||0))||a.id.localeCompare(b.id);
export function sellingProjects(projects,data) {
  const linked=ids(data);
  return projects.filter(p=>p.data.status==='published'&&p.data.distributionStatus==='dang-phan-phoi')
    .sort((a,b)=>Number(linked.includes(b.id))-Number(linked.includes(a.id))||Number(!!b.data.featured)-Number(!!a.data.featured)||rank(a.data.featuredOrder)-rank(b.data.featuredOrder)||a.id.localeCompare(b.id));
}
function overlap(a,b){const keys=new Set(list(a).map(placeKey).filter(Boolean));return list(b).map(placeKey).filter(k=>keys.has(k)).length;}
export function sidebarNews(entry,articles,mode,projects=[],limit=5){
  const d=entry.data;
  const candidates=articles.filter(a=>a.id!==entry.id&&a.data.status==='published');
  if(mode==='projects'){
    const featuredIds=new Set(projects.filter(p=>p.data.featured).map(p=>p.id));
    const linked=new Set(ids(d));
    return candidates.filter(a=>projectArticle(a.data))
      .sort((a,b)=>{
        const score=x=>Number(x.data.newsHubFeatured===true)*100+Number(x.data.featured===true)*60+Number(ids(x.data).some(id=>linked.has(id)))*40+Number(ids(x.data).some(id=>featuredIds.has(id)))*20;
        return score(b)-score(a)||rank(a.data.newsHubOrder)-rank(b.data.newsHubOrder)||newest(a,b);
      }).slice(0,limit);
  }
  if(mode!=='context')return [];
  const score=a=>{
    const x=a.data;
    return overlap(d.relatedStreets,x.relatedStreets)*50+overlap(d.relatedWards,x.relatedWards)*25+overlap(d.relatedDistricts,x.relatedDistricts)*15+
      overlap(ids(d),ids(x))*50+Number(!!d.category&&d.category===x.category)*30+
      overlap([d.focusKeyword,...list(d.secondaryKeywords)],[x.focusKeyword,...list(x.secondaryKeywords)])*20;
  };
  return candidates.map(a=>({a,score:score(a)})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||newest(a.a,b.a)).slice(0,limit).map(x=>x.a);
}
