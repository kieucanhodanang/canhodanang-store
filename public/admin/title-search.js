(function(){
  'use strict';
  const words=value=>String(value??'').normalize('NFC').toLocaleLowerCase('vi')
    .replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const fold=value=>value.normalize('NFD').replace(/\p{M}/gu,'').replace(/đ/g,'d');
  function matches(title,query){
    if(!String(query??'').trim())return true;
    const phrase=words(query);
    if(!phrase)return false;
    const target=words(title);
    return (' '+(fold(phrase)===phrase?fold(target):target)+' ').includes(' '+phrase+' ');
  }
  const formatter=new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  function timestamp(value){
    if(!value)return -Infinity;
    let s=String(value).trim();
    if(/^\d{4}-\d\d-\d\d$/.test(s))s+='T00:00:00';
    if(/^\d{4}-\d\d-\d\d[T ]\d\d:\d\d(?::\d\d(?:\.\d+)?)?$/.test(s))s=s.replace(' ','T')+'+07:00';
    const time=Date.parse(s);
    return Number.isFinite(time)?time:-Infinity;
  }
  function label(value){
    const time=timestamp(value);
    if(!Number.isFinite(time))return 'Chưa có ngày tạo';
    const parts=Object.fromEntries(formatter.formatToParts(time).map(x=>[x.type,x.value]));
    const day=parts.day+'/'+parts.month+'/'+parts.year;
    return 'Ngày tạo '+day+(/^\d{4}-\d\d-\d\d$/.test(String(value))?'':' · '+parts.hour+':'+parts.minute);
  }
  const created=d=>d.createdAt||d.date;
  const newest=(a,b)=>timestamp(created(b))-timestamp(created(a))||String(a.title||'').localeCompare(String(b.title||''),'vi');
  const status=d=>d.status==='draft'?'draft':'published';
  const badge=d=>status(d)==='draft'?'Bản nháp':'Công khai';
  window.CndTitleSearch={status,badge,matches,label,created,newest,timestamp};
})();
