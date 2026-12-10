document.querySelectorAll('.location-page').forEach(root=>{
    const fields=Array.from(root.querySelectorAll('[data-location-field]'));
    const cards=Array.from(root.querySelectorAll('[data-location-item]'));
    const empty=root.querySelector('[data-location-empty]');
    const get=(name)=>fields.find(f=>f.dataset.locationField===name)?.value||'';
    const range=(raw,filter,scale=1)=>{
      if(!filter)return true;
      if(!raw||!Number.isFinite(Number(raw)))return false;
      const [lo,hi]=filter.split(':');const value=Number(raw)/scale;
      return value>=Number(lo)&&(!hi||value<Number(hi));
    };
    const apply=()=>{
      let count=0;
      cards.forEach(card=>{
        const d=card.dataset,floors=get('floors');
        const ok=(!get('type')||d.type===get('type'))&&(!get('term')||d.term===get('term'))&&range(d.price,get('price'),1000)&&range(d.area,get('area'))&&(!floors||Boolean(d.floors)&&(floors==='4'?Number(d.floors)>=4:Number(d.floors)===Number(floors)));
        card.hidden=!ok;if(ok)count++;
      });
      if(empty)empty.hidden=count!==0||cards.length===0;
    };
    fields.forEach(f=>f.addEventListener('change',apply));
    root.querySelector('[data-location-reset]')?.addEventListener('click',()=>{fields.forEach(f=>f.value='');apply();});
  });
