(function(){
  'use strict';
  const {status,badge,matches,created,newest,label}=window.CndTitleSearch;
  const byId=id=>document.getElementById(id);
  const dialog=byId('cnd-title-search'),open=byId('cnd-search-open');
  const query=byId('cnd-search-query'),kind=byId('cnd-search-kind');
  const summary=byId('cnd-search-summary'),results=byId('cnd-search-results');
  const names={'can-ho':'Căn hộ bán','nha-dat-tho-cu':'Nhà đất bán','du-an':'Dự án','bai-viet':'Tin tức',rent:'Cho thuê'};
  const publication=byId('cnd-search-status');
  let entries=[],loaded=false,notice='',generation=0;
  const repo='kieucanhodanang/canhodanang-store';
  let pending=null,until=0;
  async function workflow(){
    if(pending&&Date.now()<until)return pending;
    until=Date.now()+60000;
    pending=(async()=>{
      const drafts=[];
      for(let page=1;;page++){
        const response=await fetch('https://api.github.com/repos/'+repo+'/pulls?state=open&base=main&per_page=100&page='+page);
        if(!response.ok)throw Error();
        const prs=await response.json();
        for(const pr of prs){
          const parts=pr.head.ref.match(/^cms\/(du-an|can-ho|nha-dat-tho-cu|bai-viet)\/([a-z0-9_-]+)$/i);
          if(!parts||pr.head.repo?.full_name!==repo)continue;
          const path='src/content/'+parts[1]+'/'+parts[2]+'.md';
          const file=await fetch('https://raw.githubusercontent.com/'+repo+'/'+pr.head.sha+'/'+path);
          if(!file.ok)throw Error();
          const front=(await file.text()).match(/^\uFEFF?---[ \t]*\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
          if(!front)throw Error();
          const d=window.jsyaml.load(front[1],{schema:window.jsyaml.JSON_SCHEMA});
          drafts.push({path,d:{title:d.title,status:'draft',createdAt:pr.created_at,transaction:d.transaction},workflow:true});
        }
        if(prs.length<100)return drafts;
      }
    })();
    return pending;
  }
  function parseRows(rows){
    return rows.flatMap(({path,d,workflow})=>{
      const match=path.match(/^src\/content\/(du-an|can-ho|nha-dat-tho-cu|bai-viet)\/(.+)\.md$/);
      if(!match||!d?.title)return [];
      const type=['cho-thue','cho-thue-ngay'].includes(d.transaction)?'rent':match[1];
      return [{d,type,group:match[1],slug:match[2],workflow}];
    });
  }
  const order=(a,b)=>newest(a.d,b.d)||a.slug.localeCompare(b.slug);
  function render(){
    if(!loaded)return;
    const found=entries.filter(x=>(!publication.value||status(x.d)===publication.value)&&(!kind.value||kind.value===x.type)&&matches(x.d.title,query.value));
    const fragment=document.createDocumentFragment();
    for(const x of found){
      const link=document.createElement('a'),meta=document.createElement('small');
      link.href='#/collections/'+x.group+'/entries/'+encodeURIComponent(x.slug);
      const tag=document.createElement('span');
      tag.className='publication '+status(x.d);
      tag.textContent=badge(x.d);
      link.append(tag,document.createTextNode(x.d.title));
      meta.textContent=label(created(x.d))+' · '+names[x.type]+(x.workflow?' · Quy trình biên tập':'');
      link.append(meta);
      fragment.append(link);
    }
    summary.textContent=found.length+' kết quả · '+found.filter(x=>status(x.d)==='draft').length+' bản nháp · Mới nhất trước'+notice;
    results.replaceChildren(fragment);
    results.scrollTop=0;
  }
  async function show(){
    if(dialog.open||open.hidden)return;
    dialog.showModal();
    query.focus();query.select();
    const request=++generation;
    loaded=false;
    results.replaceChildren();
    summary.textContent='Đang tải danh sách…';
    try{
      const response=await fetch('/admin/content-index.json',{cache:'no-store'});
      if(!response.ok)throw Error();
      const index=await response.json();
      if(request!==generation)return;
      entries=parseRows(index.entries).sort(order);
      notice=' · Đang kiểm tra bản nháp…';
      loaded=true;render();
      try{
        const drafts=await workflow();
        if(request!==generation)return;
        const keys=new Set(drafts.map(row=>row.path));
        entries=parseRows([...index.entries.filter(row=>row.d.status!=='draft'||!keys.has(row.path)),...drafts]).sort(order);
        notice='';
      }catch{
        if(request!==generation)return;
        notice=' · Chưa tải được nháp trên GitHub. Xem thêm ở Quy trình biên tập.';
      }
      render();
    }catch{summary.textContent='Không tải được danh sách. Đóng và mở lại tìm kiếm để thử lại.';}
  }
  // Decap can mount its home screen at #/ without a hash change after login.
  const navButton=document.createElement('button');
  navButton.id='cnd-nav-search';
  navButton.type='button';
  navButton.textContent='Tìm kiếm';
  navButton.title='Tìm theo tiêu đề (Ctrl + K)';
  navButton.setAttribute('aria-haspopup','dialog');
  navButton.setAttribute('aria-controls',dialog.id);
  navButton.addEventListener('click',show);
  const navItem=document.createElement('li');
  function syncSearch(){
    const link=document.querySelector('a[href$="#/workflow"],a[href$="#/workflow/"]');
    const dashboard=link||document.querySelector('a[href*="#/collections/"],a[href$="#/media"]');
    const visible=!!dashboard||/^#\/(?:collections|workflow|media)(?:\/|$)/.test(location.hash);
    if(open.hidden===visible)open.hidden=!visible;
    if(!visible&&dialog.open)dialog.close();
    const item=link?.closest('li');
    if(item){
      if(navButton.parentElement!==navItem)navItem.append(navButton);
      if(item.nextElementSibling!==navItem)item.insertAdjacentElement('afterend',navItem);
    }else{
      if(navItem.isConnected)navItem.remove();
      if(link&&link.nextElementSibling!==navButton)link.insertAdjacentElement('afterend',navButton);
      if(!link&&navButton.isConnected)navButton.remove();
    }
  }
  let queued=false;
  function schedule(){
    if(queued)return;
    queued=true;
    requestAnimationFrame(()=>{queued=false;syncSearch();});
  }
  new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['href']});
  window.addEventListener('hashchange',()=>{if(dialog.open)dialog.close();syncSearch();});
  syncSearch();
  window.addEventListener('cnd-draft-saved',()=>{until=0;});
  open.addEventListener('click',show);
  byId('cnd-search-close').addEventListener('click',()=>dialog.close());
  results.addEventListener('click',e=>{if(e.target.closest('a'))dialog.close()});
  query.addEventListener('input',render);
  publication.addEventListener('change',render);
  kind.addEventListener('change',render);
  document.addEventListener('keydown',e=>{
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!open.hidden&&!e.target.closest('input,textarea,[contenteditable]')){
      e.preventDefault();show();
    }
  });
})();
