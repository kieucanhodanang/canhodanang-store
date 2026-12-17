import { placeKey, streetName } from './streetName.mjs';
const clean = value => placeKey(value).replace(/^(duong|phuong|xa|quan) /,'');
const list = value => Array.isArray(value) ? value : [];
const contains = (value,key) => !!key && (' '+placeKey(value)+' ').includes(' '+key+' ');

export function listingNewsScore(listing, article) {
  if (article.status !== 'published') return 0;
  if (listing.project && [article.project,...list(article.relatedProjects)].includes(listing.project)) return 120;
  const street = clean(streetName(listing));
  if (!street) return 0;
  const districts = list(article.relatedDistricts).map(clean).filter(Boolean);
  const district = clean(listing.district);
  if (districts.length && district && !districts.includes(district)) return 0;
  // Exact CMS street association is authoritative, regardless of editorial category.
  if (list(article.relatedStreets).map(clean).includes(street)) return 100;
  if (contains(article.title,street)) return 80;
  if (contains(article.focusKeyword,street)) return 70;
  if (list(article.secondaryKeywords).some(v=>contains(v,street))) return 60;
  if (contains(article.description,street)||contains(article.seoDescription,street)) return 50;
  return 0;
}

export function selectListingNews(listing, entries, limit=4) {
  return entries.map(entry=>({entry,score:listingNewsScore(listing,entry.data)}))
    .filter(x=>x.score>0)
    .sort((a,b)=>b.score-a.score || Number(new Date(b.entry.data.date||0))-Number(new Date(a.entry.data.date||0)) || a.entry.id.localeCompare(b.entry.id))
    .slice(0,limit).map(x=>x.entry);
}
