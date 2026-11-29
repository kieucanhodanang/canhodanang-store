/* Decap bridge for the Markdown editor, using the documented custom-widget API. */
(function () {
  'use strict';
  const CMS = window.CMS, h = window.h, createClass = window.createClass;
  if (!CMS || !h || !createClass) return;
  const native = typeof CMS.getWidget === 'function' ? CMS.getWidget('markdown') : null;
  const fieldValue = props => String(props.value ?? '');
  const Control = createClass({
    getInitialState() { return { ready: false, legacy: false, failed: false }; },
    componentDidUpdate(previous) {
      if (previous.value !== this.props.value && this.api && this.api.getValue() !== fieldValue(this.props)) {
        this.api.setValue(fieldValue(this.props));
      }
    },
    componentWillUnmount() { this.detach(); },
    detach() {
      if (this.source && this.onInput) this.source.removeEventListener('input', this.onInput);
      if (this.observer) this.observer.disconnect();
      this.source = this.onInput = this.observer = this.api = null;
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
