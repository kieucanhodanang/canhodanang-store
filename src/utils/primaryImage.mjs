import { resolve, relative } from 'node:path';
import sharp from 'sharp';

const cache = new Map();
const root = resolve('public');

async function dimensions(pathname) {
  const path = decodeURIComponent(pathname);
  const file = resolve(root, '.' + path);
  if (relative(root, file).startsWith('..') || path.includes('\\')) return null;
  if (!cache.has(file)) {
    cache.set(file, sharp(file).metadata().then(({width, height, pageHeight, orientation}) => {
      height = pageHeight || height;
      if (!width || !height) return null;
      return orientation >= 5 ? {width: height, height: width} : {width, height};
    }).catch(() => null));
  }
  return cache.get(file);
}

// Keep the original photo URL. Never fetch external assets or guess dimensions.
export async function primaryImage(site, candidates) {
  for (const {src, caption} of candidates) {
    if (typeof src !== 'string' || !src.trim()) continue;
    try {
      const url = new URL(src.trim(), site);
      if (url.protocol !== 'https:' || url.username || url.password ||
          /placeholder|\.svg$/i.test(url.pathname)) continue;
      const size = url.origin === site ? await dimensions(url.pathname) : {};
      if (!size) continue;
      return {
        '@type': 'ImageObject', url: url.href, contentUrl: url.href,
        ...size, ...(caption?.trim() ? {caption: caption.trim()} : {})
      };
    } catch { /* Invalid URL or encoding: try the next gallery photo. */ }
  }
}
