(function(){
  'use strict';
  const {matches,created,newest,label}=window.CndTitleSearch;
  const byId=id=>document.getElementById(id);
  const dialog=byId('cnd-title-search'),open=byId('cnd-search-open');
  const query=byId('cnd-search-query'),kind=byId('cnd-search-kind');
  const summary=byId('cnd-search-summary'),results=byId('cnd-search-results');
  const names={'can-ho':'Căn hộ bán','nha-dat-tho-cu':'Nhà đất bán','du-an':'Dự án','bai-viet':'Tin tức',rent:'Cho thuê'};
  let entries=[],loaded=false;
  function render(){
    if(!loaded)return;
    const found=entries.filter(x=>(!kind.value||kind.value===x.type)&&matches(x.d.title,query.value));
    const fragment=document.createDocumentFragment();
    for(const x of found){
      const link=document.createElement('a'),meta=document.createElement('small');
      link.href='#/collections/'+x.group+'/entries/'+encodeURIComponent(x.slug);
      link.textContent=x.d.title;
      meta.textContent=label(created(x.d))+' · '+names[x.type]+(x.d.status==='draft'?' · Bản nháp':'');
      link.append(meta);
      fragment.append(link);
    }
    summary.textContent=found.length+' kết quả · Mới nhất trước · Theo dữ liệu website đã triển khai';
    results.replaceChildren(fragment);
    results.scrollTop=0;
  }
  async function show(){
    if(dialog.open||open.hidden)return;
    dialog.showModal();
    query.focus();query.select();
    loaded=false;
    results.replaceChildren();
    summary.textContent='Đang tải danh sách…';
    try{
      const response=await fetch('/admin/content-index.json',{cache:'no-store'});
      if(!response.ok)throw Error();
      const index=await response.json();
      entries=index.entries.flatMap(({path,d})=>{
        const match=path.match(/^src\/content\/(du-an|can-ho|nha-dat-tho-cu|bai-viet)\/(.+)\.md$/);
        if(!match||!d?.title)return [];
        const type=['cho-thue','cho-thue-ngay'].includes(d.transaction)?'rent':match[1];
        return [{d,type,group:match[1],slug:match[2]}];
      }).sort((a,b)=>newest(a.d,b.d)||a.slug.localeCompare(b.slug));
      loaded=true;render();
    }catch{summary.textContent='Không tải được danh sách. Đóng và mở lại tìm kiếm để thử lại.';}
  }
  function route(){
    open.hidden=!/^#\/(?:collections|workflow|media)(?:\/|$)/.test(location.hash);
    if(dialog.open)dialog.close();
  }
  window.addEventListener('hashchange',route);route();
  open.addEventListener('click',show);
  byId('cnd-search-close').addEventListener('click',()=>dialog.close());
  results.addEventListener('click',e=>{if(e.target.closest('a'))dialog.close()});
  query.addEventListener('input',render);
  kind.addEventListener('change',render);
  document.addEventListener('keydown',e=>{
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!open.hidden&&!e.target.closest('input,textarea,[contenteditable]')){
      e.preventDefault();show();
    }
  });
})();
