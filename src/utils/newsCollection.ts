import { getCollection } from 'astro:content';
import { articleCover } from './articleMedia.mjs';
export async function getNewsCollection() {
  const entries = await getCollection('bai-viet');
  return entries.map(entry => {
    const data = entry.data;
    const cover = articleCover(data, entry.body || '');
    return { ...entry, data: { ...data, image: cover.src || '/images/property-placeholder.svg', imageAlt: cover.alt || data.title, showArticleCover: cover.showCover } };
  });
}
