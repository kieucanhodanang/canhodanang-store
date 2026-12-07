import homepage from '../data/homepage.json';
import optimizedAssets from '../data/optimized-assets.json';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

type ImageChoice = { image?: string; imageAlt?: string };
type ImageEntry = { data: { image?: string | null; imageAlt?: string | null; title?: string | null } };
type Category = 'home' | 'apartments' | 'land' | 'rentals' | 'projects' | 'news';
const assets = optimizedAssets as Record<string, { social?: string }>;
const valid = (value: unknown): value is string => {
  if (typeof value !== 'string' || !value.trim() || /placeholder|\.svg(?:$|\?)|(?:^|[\/_-])(?:logo|favicon)(?:[\/_\-.]|$)/i.test(value)) return false;
  if (/^\/uploads\/[^/\\?#]+\.(?:png|jpe?g|jfif|webp|avif|gif)$/i.test(value) && !value.includes('..')) return existsSync(resolve('public', value.slice(1)));
  return /^https:\/\/[^\s<>"']+$/i.test(value);
};
const settings = (homepage as typeof homepage & { seoImages?: Partial<Record<Category, ImageChoice>> }).seoImages;
export function categorySeoImage(key: Category, entries: ImageEntry[], fallbackAlt: string, imageFor: (data: any) => unknown = d => d.image, allowOverride = true): ImageChoice {
  const configured = allowOverride ? settings?.[key] : undefined;
  if (valid(configured?.image)) return { image: configured.image, imageAlt: configured.imageAlt?.trim() || entries.find(({data}) => imageFor(data) === configured.image)?.data.imageAlt?.trim() || entries.find(({data}) => imageFor(data) === configured.image)?.data.title?.trim() || fallbackAlt };
  const candidates: ImageChoice[] = [];
  for (const {data} of entries) {
    const image = imageFor(data);
    if (valid(image)) candidates.push({ image, imageAlt: data.imageAlt?.trim() || data.title?.trim() || fallbackAlt });
  }
  // Prefer an actual visible image, rather than a floor plan, price sheet or text-heavy brochure.
  const photographic = candidates.filter(c => !/mat-bang|so-do|gia-ban|bang-gia|layout|brochure|infographic|site-plan/i.test(c.image || ''));
  return photographic.find(c => c.image && assets[c.image]?.social) || photographic[0] || candidates[0] || { imageAlt: fallbackAlt };
}
