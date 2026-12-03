
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import sharp from 'sharp';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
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


/* Watermark only published copies. Source uploads and CMS assets remain untouched. */
function propertyWatermarks() {
  return {
    name: 'property-watermarks',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const output = fileURLToPath(dir);
        const homepage = JSON.parse(await readFile('src/data/homepage.json', 'utf8'));
        const manifest = JSON.parse(await readFile('src/data/optimized-assets.json', 'utf8'));
        const valid = /^\/uploads\/[^\/\\?#]+\.(?:png|jpe?g|jfif|webp|avif)$/i;
        const logo = homepage.siteLogo;
        if (!valid.test(logo || '')) throw new Error('Watermark: missing valid site logo');
        const logoFile = await readFile(join('public', logo.slice(1)));
        const excluded = new Set([logo, homepage.siteFavicon]);
        const sources = new Set();
        const pattern = /\/uploads\/[^\/\\\s"'<>()[\]?#]+\.(?:png|jpe?g|jfif|webp|avif)(?=$|[\s"'<>()[\]?#,])/gi;
        for (const group of ['can-ho', 'nha-dat-tho-cu', 'du-an', 'bai-viet']) {
          const folder = join('src', 'content', group);
          for (const entry of await readdir(folder, { withFileTypes: true })) {
            if (!entry.isFile() || !/\.md$/i.test(entry.name)) continue;
            const markdown = await readFile(join(folder, entry.name), 'utf8');
            for (const line of markdown.split(/\r?\n/)) {
              const isLogo = /^\s*(?:-\s*)?(?:logo|siteLogo|siteFavicon|authorImage|personImage)\s*:/i.test(line);
              for (const match of line.matchAll(pattern)) {
                if (!valid.test(match[0])) continue;
                (isLogo ? excluded : sources).add(match[0]);
              }
            }
          }
        }
        const targets = new Set();
        for (const source of sources) {
          if (excluded.has(source)) continue;
          targets.add(source);
          for (const route of Object.values(manifest[source] || {})) {
            if (typeof route === 'string' && /^\/optimized\/(?:cards|banner|social)\//.test(route)) targets.add(route);
          }
        }
        const queue = [...targets];
        let processed = 0, skipped = 0;
        async function stamp(route) {
          const path = join(output, route.slice(1));
          let input;
          try { input = await readFile(path); }
          catch (error) { if (error.code === 'ENOENT') { skipped++; return; } throw error; }
          const meta = await sharp(input).metadata();
          if ((meta.pages || 1) > 1) { skipped++; return; }
          const oriented = await sharp(input).rotate().toBuffer({ resolveWithObject: true });
          const { width, height } = oriented.info;
          const pad = Math.max(1, Math.round(Math.min(width, height) * .03));
          const markWidth = Math.max(1, Math.min(width - 2 * pad, Math.round(width * .12)));
          const markHeight = Math.max(1, Math.min(height - 2 * pad, Math.round(height * (.22 * 2 / 3))));
          if (width < 16 || height < 16) { skipped++; return; }
          const mark = await sharp(logoFile).rotate().resize(markWidth, markHeight, { fit: 'inside' })
            .ensureAlpha().raw().toBuffer({ resolveWithObject: true });
          for (let i = 3; i < mark.data.length; i += 4) mark.data[i] = Math.round(mark.data[i] * .45);
          const layer = await sharp(mark.data, { raw: { width: mark.info.width, height: mark.info.height, channels: 4 } }).png().toBuffer();
          let image = sharp(oriented.data).composite([{ input: layer, left: width - pad - mark.info.width, top: height - pad - mark.info.height }]);
          if (/\.webp$/i.test(route)) image = image.webp({ quality: 76, effort: 4 });
          else if (/\.png$/i.test(route)) image = image.png({ compressionLevel: 9 });
          else if (/\.avif$/i.test(route)) image = image.avif({ quality: 55 });
          else image = image.jpeg({ quality: route.startsWith('/optimized/social/') ? 82 : 90, mozjpeg: true });
          await writeFile(path, await image.toBuffer());
          processed++;
        }
        await Promise.all(Array.from({ length: 3 }, async () => {
          while (queue.length) await stamp(queue.pop());
        }));
        logger.info('Watermarked published images: ' + processed + '; skipped missing/unsupported: ' + skipped);
      }
    }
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
    rentalRedirects(),
    propertyWatermarks()
  ]
});
