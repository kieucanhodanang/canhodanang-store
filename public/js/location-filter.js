(() => {
  const roots = document.querySelectorAll('.location-page');
  const fmt = new Intl.NumberFormat('vi-VN', {maximumFractionDigits:2});
  const numeric = raw => raw !== undefined && raw !== null && raw !== '' && Number.isFinite(Number(raw)) ? Number(raw) : null;
  const positive = raw => { const n=numeric(raw); return n!==null&&n>0?n:null; };
  const range = (raw,filter,scale=1) => {
    if(!filter)return true;
    const n=positive(raw);if(n===null)return false;
    const [lo,hi]=filter.split(':');const v=n/scale;
    return v>=Number(lo)&&(!hi||v<Number(hi));
  };
  const summary = values => {
    if(!values.length)return '';
    const lo=Math.min(...values),hi=Math.max(...values);
    return fmt.format(lo)+(lo===hi?'':' – '+fmt.format(hi));
  };
  roots.forEach(root=>{
    const fields=Array.from(root.querySelectorAll('[data-location-field]'));
    const cards=Array.from(root.querySelectorAll('[data-location-item]'));
    const grid=root.querySelector('.location-grid');
    const empty=root.querySelector('[data-location-empty]');
    const panel=root.querySelector('[data-location-panel]');
    const toggle=root.querySelector('[data-location-toggle]');
    const sort=root.querySelector('[data-location-sort]');
    const floorLabel=root.querySelector('[data-location-floor-label]');
    const field=name=>fields.find(f=>f.dataset.locationField===name);
    const get=name=>field(name)?.value||'';
    const open=value=>{if(panel)panel.hidden=!value;if(toggle)toggle.setAttribute('aria-expanded',String(value));};
    const syncFloor=()=>{
      const disabled=['Đất thổ cư','Căn hộ'].includes(get('type'));
      if(floorLabel)floorLabel.hidden=disabled;
      if(field('floors')&&disabled)field('floors').value='';
    };
    const apply=()=>{
      syncFloor();
      const visible=cards.filter(card=>{
        const d=card.dataset,floors=get('floors'),beds=get('beds');
        const floor=numeric(d.floors),bed=numeric(d.beds);
        const ok=(!get('type')||d.type===get('type'))&&(!get('term')||d.term===get('term'))&&range(d.price,get('price'),1000)&&range(d.area,get('area'))&&(!floors||floor!==null&&(floors==='4'?floor>=4:floor===Number(floors)))&&(!beds||bed!==null&&(beds==='4'?bed>=4:bed===Number(beds)));
        card.hidden=!ok;return ok;
      });
      if(empty){
        empty.hidden=visible.length!==0||cards.length===0;
        empty.textContent=empty.hidden?'':'Không có sản phẩm phù hợp bộ lọc.';
      }
      const count=root.querySelector('[data-location-count]');if(count)count.textContent=visible.length+' tin';
      root.querySelectorAll('[data-location-summary-price]').forEach(el=>{
        const term=el.dataset.locationSummaryPrice,values=visible.filter(c=>c.dataset.term===term).map(c=>positive(c.dataset.price)).filter(v=>v!==null);
        el.textContent=values.length?' · '+summary(values.map(v=>term==='ban'?v/1000:v))+(term==='ban'?' tỷ':term==='cho-thue'?' triệu/tháng':' triệu/ngày'):'';
      });
      const area=root.querySelector('[data-location-summary-area]');
      if(area){const values=visible.map(c=>positive(c.dataset.area)).filter(v=>v!==null);area.textContent=values.length?' · '+summary(values)+' m²':'';}
      const order=sort?.value||'default';
      const indexed=cards.map((card,i)=>({card,i}));
      const compareNumber=(a,b,key,dir)=>{const x=positive(a.card.dataset[key]),y=positive(b.card.dataset[key]);if(x===null||y===null)return x===y?0:x===null?1:-1;return dir*(x-y);};
      if(order!=='default')indexed.sort((a,b)=>{
        if(order==='newest')return compareNumber(a,b,'date',-1)||a.i-b.i;
        const isPrice=order.startsWith('price');
        if(isPrice&&a.card.dataset.term!==b.card.dataset.term)return a.card.dataset.term==='cho-thue'? -1:b.card.dataset.term==='cho-thue'?1:a.card.dataset.term.localeCompare(b.card.dataset.term);
        return compareNumber(a,b,isPrice?'price':'area',order.endsWith('asc')?1:-1)||a.i-b.i;
      });
      if(grid)indexed.forEach(({card})=>grid.append(card));
    };
    toggle?.addEventListener('click',()=>open(Boolean(panel?.hidden)));
    fields.forEach(f=>f.addEventListener('change',apply));
    sort?.addEventListener('change',apply);
    root.querySelector('[data-location-reset]')?.addEventListener('click',()=>{fields.forEach(f=>f.value='');apply();});
    root.querySelector('[data-location-done]')?.addEventListener('click',()=>{apply();open(false);toggle?.focus();});
    root.addEventListener('keydown',event=>{if(event.key==='Escape'&&panel&&!panel.hidden){open(false);toggle?.focus();}});
  });
})();
