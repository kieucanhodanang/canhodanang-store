
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { rentalRedirects } from './scripts/rental-redirects.mjs';

// Keep Markdown tables semantic while confining horizontal scrolling to each table.
function wrapMarkdownTables() {
  return (tree) => {
    const walk = (node) => {
      if (!Array.isArray(node.children)) return;
      node.children = node.children.map((child) => {
        if (child.type === 'element' && child.tagName === 'table') {
          return { type: 'element', tagName: 'div', properties: { className: ['markdown-table-scroll'], role: 'region', ariaLabel: 'Bảng dữ liệu', tabIndex: 0 }, children: [child] };
        }
        walk(child);
        return child;
      });
    };
    walk(tree);
  };
}

export default defineConfig({
  markdown: { gfm: true, rehypePlugins: [wrapMarkdownTables] },
  site: 'https://canhodanang.store',

  output: 'static',

  build: {
    format: 'directory',
    inlineStylesheets: 'always'
  },

  integrations: [
    sitemap({
      filter: (page) => {
        const pathname = new URL(page).pathname;

        // Không đưa trang quản trị vào Sitemap
        return !pathname.startsWith('/admin') && pathname !== '/search-index.json' && !['/mau-giao-dien-du-an', '/mau-giao-dien-du-an/'].includes(pathname);
      }
    }),
    rentalRedirects()
  ]
});
