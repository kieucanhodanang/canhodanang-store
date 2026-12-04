/* Keep native Decap widgets mounted and all existing frontmatter untouched.
   The optional-section switch is a presentation-only control. */
(function () {
  'use strict';
  if (!window.CMS || !window.h || !window.createClass) return;
  const h = window.h;
  const projectOnly = ['subdivision','projectPropertyType','productCode'];
  const common = [
    ['seo','SEO nâng cao',['seoTitle','seoDescription','focusKeyword','secondaryKeywords']],
    ['faq','Câu hỏi thường gặp (FAQ)',['faq']],
    ['social','Ảnh chia sẻ riêng',['ogImage']]
  ];
  const product = [
    ...common,
    ['audience','Ai phù hợp với bất động sản này?',['suitableAudience']],
    ['history','Lịch sử điều chỉnh giá chào',['priceHistory']],
    ['market','Dữ liệu giá thị trường tham khảo',['marketPrices']],
    ['confirmed','Ngày xác nhận giá và giao dịch',['priceConfirmedAt','listingConfirmedAt']]
  ];
  const news = [
    ...common,
    ['author','Thông tin tác giả',['articleAuthor']],
    ['projects','Dự án liên quan',['project','relatedProjects']],
    ['pin','Ghim bài kinh nghiệm theo danh mục',['sidebarCategories','sidebarPinOrder']]
  ];
  const hasData = v => {
    if (v && typeof v.toJS === 'function') v = v.toJS();
    if (v == null || v === false) return false;
    if (typeof v === 'string') return Boolean(v.trim());
    if (Array.isArray(v)) return v.some(hasData);
    if (typeof v === 'object') return Object.values(v).some(hasData);
    return true;
  };
  const isYoutube = raw => {
    try {
      const u = new URL(String(raw || '').trim());
      const host = u.hostname.toLowerCase();
      const id = host === 'youtu.be' ? u.pathname.split('/').filter(Boolean)[0] :
        ['youtube.com','www.youtube.com','m.youtube.com','youtube-nocookie.com','www.youtube-nocookie.com'].includes(host)
          ? (u.searchParams.get('v') || u.pathname.match(/^\/(?:shorts|embed|live)\/([A-Za-z0-9_-]{11})\/?$/)?.[1]) : '';
      return u.protocol === 'https:' && /^[A-Za-z0-9_-]{11}$/.test(id || '');
    } catch { return false; }
  };
  const Control = window.createClass({
    getInitialState() { return {groups:[],active:[],chosen:''}; },
    componentDidMount() { this.manual = new Map(); this.hidden = new Set(); this.tick(); this.timer = setInterval(this.tick, 300); },
    componentWillUnmount() { clearInterval(this.timer); this.hidden.forEach(el=>el.classList.remove('cnd-field-hidden')); document.documentElement.classList.remove('cnd-no-hai-van-layer'); },
    tick() {
      const entry = this.props.getEntry?.() || this.props.entry;
      const data = entry?.get?.('data');
      const kind = entry?.get?.('collection') || this.props.collection?.get?.('name');
      const route = location.hash;
      if (!data || !this.node || !kind) return;
      if (this.route !== route) { this.route = route; this.manual.clear(); }
      const own = this.node.closest('[aria-label]') || this.node.parentElement;
      const pane = own?.parentElement;
      if (!pane) return;
      // Use native field label IDs, never translated text or generated CSS classes.
      const find = name => Array.from(pane.children).find(child => {
        const label = child.querySelector(':scope > div > label[for]');
        return label && label.htmlFor.startsWith(name+'-field-');
      });
      const value = key => data.get(key);
      const isProduct = kind === 'can-ho' || kind === 'nha-dat-tho-cu';
      const youtube = kind !== 'du-an' && isYoutube(value('contentVideoUrl'));
      const groups = isProduct ? product : kind === 'bai-viet' ? news : kind === 'du-an' ? [['loan','Chính sách vay riêng của dự án',['loanCalculator']]] : [];
      const active = groups.filter(([id,,keys])=>this.manual.has(id)?this.manual.get(id):keys.some(key=>hasData(value(key)))).map(g=>g[0]);
      const toHide = new Set();
      groups.forEach(([id,,keys])=>{ if(!active.includes(id))keys.forEach(key=>toHide.add(key)); });
      if (isProduct) {
        ['gallery','featuredOrder','projectPinOrder'].forEach(key=>toHide.add(key));
        if(value('project')!=='vinhomes-hai-van-bay')projectOnly.forEach(key=>toHide.add(key));
      }
      if (kind === 'du-an' && value('slug')!=='vinhomes-hai-van-bay')toHide.add('haiVanZoneImages');
      document.documentElement.classList.toggle('cnd-no-hai-van-layer',kind==='du-an'&&value('slug')!=='vinhomes-hai-van-bay');
      if (youtube) { toHide.add('image'); toHide.add('ogImage'); }
      const next = new Set([...toHide].map(find).filter(Boolean));
      this.hidden.forEach(el=>{if(!next.has(el))el.classList.remove('cnd-field-hidden');});
      next.forEach(el=>el.classList.add('cnd-field-hidden'));
      this.hidden = next;
      // The mixed-list add menu is portalled; suppress only its exact H option.
      document.querySelectorAll('button,[role="menuitem"],[role="option"]').forEach(el=>{
        if (/^H\s*[—–-]\s*CHỈ dự án Vinhomes Hải Vân Bay \(4 phân khu\)$/i.test(el.textContent.trim()))
          el.classList.toggle('cnd-hai-van-layer-option',true);
      });
      if (JSON.stringify(groups)!==JSON.stringify(this.state.groups)||active.join(',')!==this.state.active.join(',')||youtube!==this.state.youtube) this.setState({groups,active,youtube});
      own.classList.remove('cnd-field-hidden');
    },
    choose(id) { this.manual.set(id,true); this.setState({chosen:''},this.tick); },
    collapse(id) { this.manual.set(id,false); this.tick(); },
    render() {
      const groups = this.state.groups, active = this.state.active;
      const available = groups.filter(g=>!active.includes(g[0]));
      return h('div',{ref:el=>{this.node=el},className:'cnd-optional-panel'},
        h('p',{},'Chỉ thêm các nhóm cần dùng. Thu gọn không xóa dữ liệu.'),
        h('div',{className:'cnd-optional-row'},
          h('select',{value:this.state.chosen,onChange:e=>this.setState({chosen:e.target.value}), 'aria-label':'Chọn chức năng bổ sung'},
            h('option',{value:''},'+ Thêm chức năng'), ...available.map(g=>h('option',{key:g[0],value:g[0]},g[1]))),
          h('button',{type:'button',disabled:!this.state.chosen,onClick:()=>this.choose(this.state.chosen)},'Thêm')),
        active.length ? h('div',{className:'cnd-optional-tags'},...groups.filter(g=>active.includes(g[0])).map(g=>h('button',{type:'button',key:g[0],onClick:()=>this.collapse(g[0]),title:'Thu gọn, giữ nguyên dữ liệu'},g[1]+' ×'))) : null,
        this.state.youtube ? h('p',{className:'cnd-video-note'},'Video YouTube làm đại diện. Ảnh cũ vẫn được lưu; thẻ và ảnh chia sẻ dùng thumbnail YouTube.') : null
      );
    }
  });
  window.CMS.registerWidget('cnd-optional-sections',Control);
})();
