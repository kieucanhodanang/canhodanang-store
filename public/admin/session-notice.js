/* Keep native Decap local backup and OAuth. Never read/store tokens. */
(function(){
  'use strict';
  const original=window.fetch;
  if(typeof original!=='function')return;
  const repoPath='/repos/kieucanhodanang/canhodanang-store';
  const editor=()=>/^#\/?collections\/[^/]+\/(new|entries\/)/.test(location.hash);
  const isRepo=input=>{try{const u=new URL(typeof input==='string'||input instanceof URL?input:input.url,location.href);return u.origin==='https://api.github.com'&&(u.pathname===repoPath||u.pathname.startsWith(repoPath+'/'));}catch{return false;}};
  let notice;
  function show(code){
    if(!editor())return;
    const messages={401:'401 — Phiên đăng nhập GitHub không hợp lệ. Giữ nguyên tab này, mở CMS ở tab mới và đăng nhập lại. Kiểm tra bản sao lưu của Decap trước khi đóng tab cũ.',403:'403 — GitHub từ chối quyền truy cập hoặc giới hạn API. Giữ nguyên bài đang soạn.',409:'409 — Xung đột dữ liệu GitHub. Không ghi đè bài trước khi kiểm tra.',422:'422 — GitHub không chấp nhận dữ liệu gửi lên.',429:'429 — Quá nhiều yêu cầu GitHub. Thử lại sau.',0:'Không kết nối được GitHub. Kiểm tra mạng, giữ nguyên tab đang soạn.'};
    const message=messages[code]||(code>=500?code+' — Máy chủ GitHub đang gặp sự cố. Giữ nguyên bài đang soạn.':null);
    if(!message)return;
    if(!notice){notice=document.createElement('div');notice.setAttribute('role','alert');Object.assign(notice.style,{position:'fixed',zIndex:'2147483647',bottom:'16px',left:'16px',maxWidth:'min(500px, calc(100vw - 32px))',background:'#fff',color:'#862b21',border:'1px solid #bc6b59',padding:'12px',borderRadius:'6px',boxShadow:'0 3px 15px #0002',font:'14px/1.5 system-ui'});document.body.appendChild(notice);}
    notice.replaceChildren();const text=document.createElement('div');text.textContent=message;notice.append(text);
    if(code===401){const link=document.createElement('a');link.href='/admin/';link.target='_blank';link.rel='noopener noreferrer';link.textContent='Mở CMS ở tab mới';link.style.marginRight='12px';notice.append(link);}
    const dismiss=document.createElement('button');dismiss.type='button';dismiss.textContent='Đóng';dismiss.onclick=()=>{notice.remove();notice=null;};notice.append(dismiss);
  }
  window.fetch=async function(input,init){const relevant=isRepo(input);try{const response=await original.apply(this,arguments);if(relevant&&!response.ok)show(response.status);return response;}catch(error){if(relevant)show(0);throw error;}};
  window.addEventListener('hashchange',()=>{if(notice){notice.remove();notice=null;}});
})();
