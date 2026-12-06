import homepage from '../data/homepage.json';

type ImageChoice = { image?: string; imageAlt?: string };
type ImageEntry = { data: { image?: string | null; imageAlt?: string | null; title?: string | null } };
type Category = 'home' | 'apartments' | 'land' | 'rentals' | 'projects' | 'news';
const valid = (value: unknown): value is string => typeof value === 'string' && (/^\/(?!\/)/.test(value) || /^https:\/\//i.test(value)) && !/placeholder|\.svg(?:$|\?)/i.test(value);
const settings = (homepage as typeof homepage & { seoImages?: Partial<Record<Category, ImageChoice>> }).seoImages;
export function categorySeoImage(key: Category, entries: ImageEntry[], fallbackAlt: string, imageFor: (data: any) => unknown = d => d.image, allowOverride = true): ImageChoice {
  const configured = allowOverride ? settings?.[key] : undefined;
  if (valid(configured?.image)) return { image: configured.image, imageAlt: configured.imageAlt?.trim() || fallbackAlt };
  for (const {data} of entries) {
    const image = imageFor(data);
    if (valid(image)) return { image, imageAlt: data.imageAlt?.trim() || data.title?.trim() || fallbackAlt };
  }
  return { imageAlt: fallbackAlt };
}
