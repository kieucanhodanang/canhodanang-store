/* Decap bridge for the Markdown editor, including the native media library. */
(function () {
  'use strict';
  const CMS = window.CMS, h = window.h, createClass = window.createClass;
  if (!CMS || !h || !createClass) return;
  const native = typeof CMS.getWidget === 'function' ? CMS.getWidget('markdown') : null;
  const fieldValue = props => String(props.value ?? '');
  const allowedImage = /\.(?:jpe?g|jfif|png|webp|gif|avif|svg|bmp|tiff?)(?:[?#].*)?$/i;
  const read = (obj,key) => obj?.[key] ?? obj?.get?.(key);
  const publicPath = value => {
    let s = typeof value === 'string' ? value.trim() : '';
    if (/^(?:\/)?public\/uploads\//.test(s)) s = '/' + s.replace(/^\/?public\//, '');
    else if (/^uploads\//.test(s)) s = '/' + s;
    if (!/^\/uploads\/(?!\/)/.test(s) && !/^https?:\/\//i.test(s)) return '';
    if (/[\u0000-\u001f<>"'\\]/.test(s)) return '';
    try {
      const url = new URL(s, window.location.origin);
      if (url.username || url.password || s.split(/[/?#]/).includes('..')) return '';
      if (url.origin === window.location.origin) {
        if (!/^\/uploads\/(?!\/)/.test(url.pathname) || !allowedImage.test(url.pathname)) return '';
        return url.pathname.replace(/\(/g,'%28').replace(/\)/g,'%29');
      }
      return url.href.replace(/\(/g,'%28').replace(/\)/g,'%29');
    } catch { return ''; }
  };
  const mediaResultPath = result => {
    if (!result || /FAIL(?:URE|ED)?/i.test(String(result.type || ''))) return '';
    const payload = read(result, 'payload');
    for (const candidate of [payload, read(payload, 'file'), result]) {
      const path = publicPath(read(candidate, 'path'));
      if (path && allowedImage.test(path)) return path;
    }
    return '';
  };
  const draftMedia = props => {
    try {
      const entry = props.getEntry?.() || props.entry;
      const files = read(entry,'mediaFiles');
      return files?.toArray?.() || (Array.isArray(files) ? files : []);
    } catch (_) { return []; }
  };
  const mediaKey = item => String(read(item,'id') || read(item,'path') || '');
  const normalizeName = name => String(name || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[đĐ]/g,'d').toLowerCase().replace(/[^a-z0-9.]+/g,'-');
  const findNewDraftPath = (props,file,before) => {
    const matches = draftMedia(props).filter(item => {
      if (before.has(mediaKey(item))) return false;
      const original = read(item,'file');
      const path = publicPath(read(item,'path'));
      if (!path || !allowedImage.test(path)) return false;
      return original === file || (normalizeName(read(item,'name') || path.split('/').pop()) === normalizeName(file.name));
    });
    return matches.length === 1 ? publicPath(read(matches[0],'path')) : '';
  };
  const markdownText = s => String(s || '').replace(/[\r\n]+/g, ' ').replace(/[\\[\]<>*_~]/g, '\\$&').trim();
  const Control = createClass({
    getInitialState() {
      this.mediaID = 'cnd-markdown-' + (window.crypto?.randomUUID?.() || Math.random().toString(36).slice(2));
      this.assetURLs = new Map();
      this.pendingPreview = '';
      return { ready: false, legacy: false, failed: false };
    },
    componentDidUpdate(previous) {
      if (previous.value !== this.props.value && this.api && this.api.getValue() !== fieldValue(this.props)) this.api.setValue(fieldValue(this.props));
      const selected = this.props.mediaPaths?.get?.(this.mediaID) ?? this.props.mediaPaths?.[this.mediaID];
      if (selected && this.panel && selected !== this.lastMedia) {
        this.lastMedia = selected;
        const first = typeof selected === 'string' ? selected : selected.get?.(0) || selected[0] || selected;
        const value = typeof first === 'string' ? first : read(first,'path');
        this.clearPendingPreview();
        this.pendingFile = null;
        this.panel.querySelector('[data-cnd-file]').value = '';
        this.panel.querySelector('[data-cnd-retry]').hidden = true;
        this.setImagePath(value);
        this.props.onRemoveInsertedMedia?.(this.mediaID);
      } else if (!selected) this.lastMedia = null;
      if (previous.getAsset !== this.props.getAsset) this.refreshImages();
    },
    componentWillUnmount() {
      this.detach();
      this.props.onRemoveInsertedMedia?.(this.mediaID);
      this.props.onRemoveMediaControl?.(this.mediaID);
    },
    detach() {
      if (this.source && this.onInput) this.source.removeEventListener('input', this.onInput);
      if (this.observer) this.observer.disconnect();
      if (this.previewObserver) this.previewObserver.disconnect();
      this.panel?.remove();
      this.source = this.onInput = this.observer = this.previewObserver = this.api = this.panel = null;
      for (const url of this.assetURLs.values()) { if (url.startsWith('blob:')) window.URL.revokeObjectURL(url); }
      this.assetURLs.clear();
      this.clearPendingPreview();
      this.pendingFile = null;
    },
    clearPendingPreview() {
      if (this.pendingPreview) window.URL.revokeObjectURL(this.pendingPreview);
      this.pendingPreview = '';
    },
    resolveAssetURL(path) {
      if (this.assetURLs.has(path)) return this.assetURLs.get(path);
      if (!this.props.getAsset || !path.startsWith('/uploads/')) return '';
      // Some Decap versions index draft assets by repository path, not public URL.
      let fallback = '';
      for (const candidate of [path, 'public' + path]) {
        try {
          const asset = this.props.getAsset(candidate, this.props.field);
          const url = String(asset?.url || asset || '');
          if (/^blob:/i.test(url)) return url;
          if (/^(?:https?:\/\/|\/uploads\/)/i.test(url) && !fallback) fallback = url;
        } catch (_) {}
      }
      return fallback;
    },
    refreshImages() {
      const doc = this.frame?.contentDocument;
      if (!doc || !this.api) return;
      for (const image of doc.querySelectorAll('#preview img')) {
        const path = image.dataset.cndPath || image.getAttribute('src');
        if (!path) continue;
        image.dataset.cndPath = path;
        if (/^cnd-width-(50|75|100)$/.test(image.title)) {
          image.style.width = image.title.slice(10) + '%';
          image.style.maxWidth = '100%';
          image.style.height = 'auto';
          image.style.display = 'block';
          image.style.margin = '0 auto';
        }
        if (!path.startsWith('/uploads/')) continue;
        const url = this.resolveAssetURL(path);
        if (url && image.getAttribute('src') !== url) image.setAttribute('src', url);
      }
      if (this.panel && !this.panel.hidden) this.updateImagePreview();
    },
    setImagePath(value) {
      if (!this.panel) return;
      const path = publicPath(value);
      this.panel.querySelector('[data-cnd-url]').value = path;
      this.panel.querySelector('[data-cnd-file-name]').textContent = path ? 'Ảnh đã chọn: ' + path.split('/').pop() : '';
      this.panel.querySelector('[data-cnd-status]').textContent = path ? 'Đã nhận đường dẫn ảnh. Nhập ALT và bấm Chèn ảnh.' : 'Đường dẫn ảnh không hợp lệ.';
      this.updateImagePreview();
    },
    updateImagePreview() {
      if (!this.panel) return;
      const img = this.panel.querySelector('[data-cnd-preview]');
      const path = publicPath(this.panel.querySelector('[data-cnd-url]').value);
      const src = this.resolveAssetURL(path) || path || this.pendingPreview;
      img.hidden = !src;
      if (src && img.getAttribute('src') !== src) img.setAttribute('src', src);
      if (!src) img.removeAttribute('src');
    },
    openImagePanel() {
      if (!this.panel || !this.source) return;
      if (this.uploading) return;
      this.insertRange = [this.source.selectionStart, this.source.selectionEnd];
      this.insertOriginalValue = this.source.value;
      this.panel.hidden = false;
      this.panel.querySelector('[data-cnd-alt]').value = this.source.value.slice(...this.insertRange).replace(/\n/g, ' ').slice(0, 250);
      this.clearPendingPreview();
      this.panel.querySelector('[data-cnd-file]').value = '';
      this.panel.querySelector('[data-cnd-file-name]').textContent = '';
      this.panel.querySelector('[data-cnd-retry]').hidden = true;
      this.pendingFile = null;
      this.panel.querySelector('[data-cnd-url]').value = '';
      this.panel.querySelector('[data-cnd-gallery]').hidden = true;
      this.panel.querySelector('[data-cnd-gallery-search]').value = '';
      this.panel.querySelector('[data-cnd-caption]').value = '';
      this.panel.querySelector('[data-cnd-size]').value = '100';
      this.panel.querySelector('[data-cnd-status]').textContent = '';
      this.updateImagePreview();
      this.panel.scrollIntoView({ block: 'nearest' });
    },
    async openGallery() {
      const panel = this.panel;
      if (!panel || this.uploading) return;
      const gallery = panel.querySelector('[data-cnd-gallery]');
      gallery.hidden = false;
      const status = panel.querySelector('[data-cnd-gallery-status]');
      status.textContent = 'Đang lấy danh sách tệp ảnh…';
      try {
        const response = await window.fetch('/admin/media-catalog.json', {cache:'no-store'});
        if (!response.ok) throw new Error('HTTP ' + response.status);
        const published = await response.json();
        if (!Array.isArray(published)) throw new Error('Danh sách ảnh không hợp lệ');
        if (this.panel !== panel) return;
        const map = new Map();
        for (const item of [...published,...draftMedia(this.props).map(item=>({name:read(item,'name'),path:read(item,'path')}))]) {
          const path = publicPath(item.path);
          if (!path || !path.startsWith('/uploads/')) continue;
          map.set(path,{path,name:String(item.name || decodeURIComponent(path.split('/').pop()))});
        }
        this.galleryItems = Array.from(map.values()).sort((a,b)=>a.name.localeCompare(b.name,'vi'));
        this.galleryLimit = 24;
        this.renderGallery();
      } catch(error) {
        if (this.panel === panel) status.textContent = 'Không tải được danh sách ảnh: ' + (error.message || 'Lỗi kết nối') + '. Bấm chọn ảnh có sẵn để thử lại.';
      }
    },
    renderGallery() {
      const panel = this.panel;
      if (!panel) return;
      const list = panel.querySelector('[data-cnd-gallery-list]');
      const status = panel.querySelector('[data-cnd-gallery-status]');
      const query = normalizeName(panel.querySelector('[data-cnd-gallery-search]').value);
      const filtered = (this.galleryItems || []).filter(item=>normalizeName(item.name).includes(query));
      list.replaceChildren();
      const doc = list.ownerDocument;
      for (const item of filtered.slice(0,this.galleryLimit || 24)) {
        const button = doc.createElement('button');
        button.type = 'button';
        button.style.cssText = 'text-align:left;border:1px solid #b8c7d2;border-radius:4px;padding:6px;background:white;min-width:0;cursor:pointer;';
        const img = doc.createElement('img');
        img.src = this.resolveAssetURL(item.path) || item.path;
        img.alt = '';
        img.loading = 'lazy';
        img.style.cssText = 'width:100%;height:90px;object-fit:contain;background:#edf2f7;display:block;';
        const name = doc.createElement('span');
        name.textContent = item.name;
        name.style.cssText = 'display:block;font-size:12px;overflow-wrap:anywhere;margin-top:5px;';
        button.append(img,name);
        button.onclick = () => {
          this.clearPendingPreview();
          this.pendingFile = null;
          panel.querySelector('[data-cnd-retry]').hidden = true;
          this.setImagePath(item.path);
          if (!panel.querySelector('[data-cnd-alt]').value.trim()) {
            panel.querySelector('[data-cnd-alt]').value = item.name.replace(/\.[^.]+$/,'').replace(/[-_]+/g,' ');
          }
          panel.querySelector('[data-cnd-gallery]').hidden = true;
          panel.querySelector('[data-cnd-alt]').focus();
        };
        list.append(button);
      }
      status.textContent = filtered.length ? 'Hiển thị ' + Math.min(filtered.length,this.galleryLimit || 24) + '/' + filtered.length + ' ảnh. Bấm ảnh để chọn.' : 'Không tìm thấy ảnh phù hợp.';
      panel.querySelector('[data-cnd-gallery-more]').hidden = filtered.length <= (this.galleryLimit || 24);
    },
    async openLibrary() {
      if (this.uploading || !this.panel) return;
      if (typeof this.props.onOpenMediaLibrary !== 'function') {
        this.panel.querySelector('[data-cnd-status]').textContent = 'Thư viện chưa khả dụng. Hãy dùng trình soạn thảo cũ hoặc nhập URL.';
        return;
      }
      const doc = this.frame?.contentDocument;
      if (doc?.fullscreenElement) { try { await doc.exitFullscreen(); } catch (_) {} }
      if (!this.panel) return;
      this.props.onOpenMediaLibrary({ controlID: this.mediaID, forImage: true, allowMultiple: false, value: [], field: this.props.field });
    },
    async uploadImage(file) {
      const panel = this.panel;
      if (!panel || this.uploading) return;
      const status = panel.querySelector('[data-cnd-status]');
      const name = panel.querySelector('[data-cnd-file-name]');
      const retry = panel.querySelector('[data-cnd-retry]');
      const input = panel.querySelector('[data-cnd-file]');
      const insert = panel.querySelector('[data-cnd-insert]');
      this.clearPendingPreview();
      this.pendingFile = null;
      panel.querySelector('[data-cnd-url]').value = '';
      retry.hidden = true;
      name.textContent = file ? 'Tệp đã chọn: ' + file.name : '';
      if (!file || !allowedImage.test(file.name) || (file.type && !file.type.startsWith('image/')) || !file.size) {
        status.textContent = 'Tệp không hợp lệ hoặc rỗng. Hãy chọn ảnh JPG, PNG, WebP hoặc định dạng ảnh được hỗ trợ.';
        this.updateImagePreview();
        return;
      }
      // File selected in the editor iframe is converted into the parent realm for Decap.
      let upload = file;
      try {
        if (typeof window.File === 'function' && !(file instanceof window.File)) upload = new window.File([file], file.name, { type: file.type, lastModified: file.lastModified });
      } catch (_) { /* Native Decap can also process the original iframe File. */ }
      this.pendingFile = upload;
      try { this.pendingPreview = window.URL.createObjectURL(upload); } catch (_) {}
      this.updateImagePreview();
      if (typeof this.props.onPersistMedia !== 'function') {
        status.textContent = 'Đã chọn tệp, nhưng Decap không cung cấp API tải trực tiếp. Hãy mở Thư viện ảnh / Tải lên.';
        return;
      }
      this.uploading = true;
      input.disabled = insert.disabled = retry.disabled = true;
      status.textContent = 'Đang tải ' + upload.name + ' qua Decap CMS…';
      const before = new Set(draftMedia(this.props).map(mediaKey));
      try {
        const result = await this.props.onPersistMedia(upload, { field: this.props.field });
        // Decap returns different Redux action shapes for draft and published media.
        if (result && /FAIL(?:URE|ED)?/i.test(String(result.type || ''))) throw new Error('Decap báo tải ảnh thất bại.');
        const path = mediaResultPath(result) || findNewDraftPath(this.props, upload, before);
        if (!path || !allowedImage.test(path)) throw new Error('Decap chưa trả về đường dẫn ảnh hợp lệ.');
        if (this.panel !== panel) return;
        const previousURL = this.assetURLs.get(path);
        if (previousURL?.startsWith('blob:')) window.URL.revokeObjectURL(previousURL);
        if (this.pendingPreview) this.assetURLs.set(path, this.pendingPreview);
        this.pendingPreview = '';
        this.pendingFile = null;
        this.setImagePath(path);
      } catch (error) {
        if (this.panel === panel) {
          status.textContent = 'Tệp đã chọn nhưng chưa xác nhận lưu ảnh: ' + (error?.message || 'Lỗi tải ảnh') + ' Hãy kiểm tra Thư viện ảnh trước khi thử lại.';
          retry.hidden = false;
        }
      } finally {
        this.uploading = false;
        if (this.panel === panel) input.disabled = insert.disabled = retry.disabled = false;
      }
    },
    insertImage() {
      if (!this.panel || !this.source || this.uploading) return;
      const status = this.panel.querySelector('[data-cnd-status]');
      const rawURL = this.panel.querySelector('[data-cnd-url]').value;
      const path = publicPath(rawURL);
      const alt = markdownText(this.panel.querySelector('[data-cnd-alt]').value);
      if (!path) {
        if (this.pendingFile && !this.panel.querySelector('[data-cnd-retry]').hidden) {
          status.textContent = 'Ảnh chưa có đường dẫn lưu hợp lệ. Hãy dùng Thư viện ảnh / Tải lên để chọn ảnh đã tải, hoặc thử tải lại nếu ảnh chưa có trong thư viện.';
        } else {
          status.textContent = rawURL.trim() ? 'URL ảnh không hợp lệ. Ảnh trên website phải nằm trong /uploads/ và có tên tệp ảnh, không dùng mã UUID của ảnh xem trước.' : 'Chưa có URL ảnh hợp lệ. Chọn ảnh từ thư viện hoặc tải ảnh lên trước.';
        }
        this.panel.querySelector('[data-cnd-url]').focus();
        return;
      }
      if (!alt) {
        status.textContent = 'Ảnh đã có URL. Anh/chị chỉ cần nhập ALT mô tả ảnh rồi bấm Chèn ảnh.';
        this.panel.querySelector('[data-cnd-alt]').focus();
        return;
      }
      const caption = markdownText(this.panel.querySelector('[data-cnd-caption]').value);
      const size = this.panel.querySelector('[data-cnd-size]').value;
      const title = size === '50' || size === '75' ? ' "cnd-width-' + size + '"' : '';
      const text = '\n\n![' + alt + '](' + path + title + ')' + (caption ? '\n\n*' + caption + '*' : '') + '\n\n';
      if (this.insertOriginalValue !== this.source.value) {
        status.textContent = 'Nội dung đã thay đổi. Hãy hủy và chọn lại vị trí chèn ảnh.';
        return;
      }
      const start = Math.min(this.insertRange[0], this.source.value.length);
      const end = Math.min(this.insertRange[1], this.source.value.length);
      this.source.setRangeText(text, start, end, 'end');
      this.clearPendingPreview();
      this.pendingFile = null;
      this.panel.hidden = true;
      this.source.focus();
      this.source.dispatchEvent(new this.frame.contentWindow.Event('input', { bubbles: true }));
    },
    installImagePanel(doc) {
      const toolbar = doc.querySelector('.md-toolbar');
      const imageButton = toolbar?.querySelector('[data-action="image"]');
      if (!toolbar || !imageButton) return;
      const panel = doc.createElement('section');
      panel.hidden = true;
      panel.style.cssText = 'padding:12px 16px;border-bottom:1px solid #dce4ea;background:#f8fafc;';
      panel.innerHTML = '<div style="font-weight:700;margin-bottom:8px">Chèn hình ảnh</div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px"><button type="button" data-cnd-gallery-open>Chọn ảnh có sẵn</button><button type="button" data-cnd-library>Thư viện Decap / Tải lên</button><label style="cursor:pointer">Tải ảnh từ máy tính <input type="file" accept="image/*" data-cnd-file></label></div>' +
        '<div data-cnd-file-name role="status" style="font-weight:600;overflow-wrap:anywhere;margin-bottom:6px"></div>' +
        '<div data-cnd-gallery hidden style="margin:8px 0;padding:10px;border:1px solid #cbd5e1;border-radius:5px;background:white"><label>Tìm ảnh theo tên<input type="search" data-cnd-gallery-search placeholder="Ví dụ: legend, newtown, bluehouse" style="display:block;width:100%;margin:4px 0;padding:7px"></label><div data-cnd-gallery-status role="status" style="margin:6px 0"></div><div data-cnd-gallery-list style="display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:8px;max-height:420px;overflow:auto"></div><button type="button" data-cnd-gallery-more hidden>Xem thêm ảnh</button></div>' +
        '<div data-cnd-drop style="padding:10px;border:1px dashed #9aaab8;margin-bottom:8px;text-align:center">Kéo thả một ảnh vào đây</div>' +
        '<label style="display:block">URL ảnh (tự điền; chỉ nhập nếu dùng ảnh ngoài)<input data-cnd-url type="text" placeholder="/uploads/ten-anh.webp hoặc https://..." style="display:block;width:100%;margin:4px 0 8px;padding:7px"></label>' +
        '<label style="display:block">ALT mô tả ảnh (SEO)<input data-cnd-alt type="text" style="display:block;width:100%;margin:4px 0 8px;padding:7px"></label>' +
        '<label style="display:block">Chú thích dưới ảnh (tùy chọn)<input data-cnd-caption type="text" style="display:block;width:100%;margin:4px 0 8px;padding:7px"></label>' +
        '<label>Kích thước <select data-cnd-size><option value="100">100%</option><option value="75">75%</option><option value="50">50%</option></select></label>' +
        '<div><img data-cnd-preview hidden alt="Xem trước ảnh" style="max-width:100%;max-height:180px;object-fit:contain;margin:8px 0"></div>' +
        '<div data-cnd-status role="status" style="color:#475569;margin:6px 0"></div>' +
        '<div style="display:flex;gap:8px"><button type="button" data-cnd-retry hidden>Thử tải lại</button><button type="button" data-cnd-insert>Chèn ảnh</button><button type="button" data-cnd-cancel>Hủy</button></div>';
      toolbar.after(panel);
      this.panel = panel;
      panel.querySelectorAll('button').forEach(b => b.style.cssText = 'padding:7px 12px;border:1px solid #b8c7d2;border-radius:4px;background:white;cursor:pointer;');
      imageButton.onclick = () => this.openImagePanel();
      panel.querySelector('[data-cnd-library]').onclick = () => this.openLibrary();
      panel.querySelector('[data-cnd-gallery-open]').onclick = () => this.openGallery();
      panel.querySelector('[data-cnd-gallery-search]').oninput = () => { this.galleryLimit = 24; this.renderGallery(); };
      panel.querySelector('[data-cnd-gallery-more]').onclick = () => { this.galleryLimit += 24; this.renderGallery(); };
      panel.querySelector('[data-cnd-url]').oninput = () => { this.clearPendingPreview(); this.pendingFile = null; panel.querySelector('[data-cnd-retry]').hidden = true; this.updateImagePreview(); };
      panel.querySelector('[data-cnd-insert]').onclick = () => this.insertImage();
      panel.querySelector('[data-cnd-cancel]').onclick = () => { if (!this.uploading) { this.clearPendingPreview(); this.pendingFile = null; panel.hidden = true; } };
      panel.querySelector('[data-cnd-retry]').onclick = () => { if (this.pendingFile) this.uploadImage(this.pendingFile); };
      panel.querySelector('[data-cnd-file]').onchange = e => { const file = e.target.files?.[0]; if (file) this.uploadImage(file); };
      const handleDrop = e => {
        if (!e.dataTransfer?.files?.length) return;
        e.preventDefault();
        if (panel.hidden) this.openImagePanel();
        if (e.dataTransfer.files.length !== 1) { panel.querySelector('[data-cnd-status]').textContent = 'Vui lòng kéo thả từng ảnh.'; return; }
        this.uploadImage(e.dataTransfer.files[0]);
      };
      for (const target of [panel.querySelector('[data-cnd-drop]'), this.source]) {
        target.addEventListener('dragover', e => { if (Array.from(e.dataTransfer?.types || []).includes('Files')) e.preventDefault(); });
        target.addEventListener('drop', handleDrop);
      }
      const preview = doc.getElementById('preview');
      if (preview && typeof MutationObserver === 'function') {
        this.previewObserver = new MutationObserver(() => this.refreshImages());
        this.previewObserver.observe(preview, { childList: true, subtree: true });
      }
      this.refreshImages();
    },
    onLoad() {
      this.detach();
      try {
        const frame = this.frame;
        const api = frame?.contentWindow?.markdownEditor;
        const source = frame?.contentDocument?.getElementById('source');
        if (!api || !source) throw new Error('Không tải được trình soạn thảo');
        api.setValue(fieldValue(this.props));
        this.api = api;
        this.source = source;
        this.onInput = () => this.props.onChange(api.getValue());
        source.addEventListener('input', this.onInput);
        this.installImagePanel(frame.contentDocument);
        const size = () => {
          if (this.frame !== frame || frame.contentDocument.fullscreenElement) return;
          const doc = frame.contentDocument, root = doc.getElementById('editor');
          const css = frame.contentWindow.getComputedStyle(doc.body);
          const height = Math.max(360, Math.ceil(root.getBoundingClientRect().height + parseFloat(css.paddingTop) + parseFloat(css.paddingBottom) + 4));
          if (frame.style.height !== height + 'px') frame.style.height = height + 'px';
        };
        if (typeof ResizeObserver === 'function') { this.observer = new ResizeObserver(size); this.observer.observe(frame.contentDocument.getElementById('editor')); }
        this.setState({ ready: true, failed: false }, size);
      } catch (e) { this.detach(); this.setState({ ready: false, failed: true }); }
    },
    toggle() {
      if (this.uploading) return;
      this.detach();
      this.setState(state => ({ legacy: !state.legacy, ready: false, failed: false }));
    },
    render() {
      const props = this.props, state = this.state;
      const old = native?.control;
      const fallback = old ? h(old, Object.assign({}, props, { field: props.field.set('widget', 'markdown') })) : h('textarea', {
        id: props.forID, value: fieldValue(props), onChange: e => props.onChange(e.target.value),
        style: { width: '100%', minHeight: '300px', fontFamily: 'monospace' }
      });
      return h('div', { style: { minWidth: 0 } },
        h('button', { type: 'button', onClick: this.toggle, style: { border: '1px solid #ccd6df', background: '#fff', color: '#263746', borderRadius: 4, padding: '6px 10px', marginBottom: 6, cursor: 'pointer' } }, state.legacy ? 'Trở lại Markdown nâng cao' : 'Trình soạn thảo cũ / thư viện ảnh'),
        state.legacy || state.failed ? fallback : h('div', {},
          !state.ready && h('p', { role: 'status' }, 'Đang tải trình soạn thảo Markdown…'),
          h('iframe', { ref: node => { this.frame = node; }, title: 'Nội dung Markdown truyền thống', src: '/admin/markdown-editor.html?cms=1', onLoad: this.onLoad, allowFullScreen: true, style: { width: '100%', minHeight: '360px', height: '640px', border: 0, display: 'block' } })
        )
      );
    }
  });
  CMS.registerWidget('markdown-gfm', Control, native?.preview);
})();
