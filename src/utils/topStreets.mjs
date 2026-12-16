import {placeKey,streetName} from './streetName.mjs';

const rowKey = item => item.kind + '/' + item.id;
const compare = (a,b) => b.count-a.count || a.name.localeCompare(b.name,'vi') || a.slug.localeCompare(b.slug);

// Use the local intersection for both ranking and the count shown alongside the link.
export function topStreets(groups, category, scope) {
  const ids = scope && new Set(scope.map(rowKey));
  return groups.filter(g => g.dimension==='duong' && g.category===category)
    .map(g => ({...g,count:ids ? g.items.filter(item=>ids.has(rowKey(item))).length : g.items.length}))
    .filter(g => g.count>0).sort(compare).slice(0,10);
}

// A street can have several destination pages. Count inventory once, including
// categories still below the threshold for their own street page.
export function siteStreets(groups, inventory) {
  const streets = new Map();
  for (const g of groups) {
    if (g.dimension!=='duong'||!g.items.length) continue;
    if (!streets.has(g.slug)) streets.set(g.slug,{name:g.name,slug:g.slug,count:0,pages:[]});
    streets.get(g.slug).pages.push(g);
  }
  for (const row of inventory) {
    const slug=placeKey(streetName(row.data,{allowProject:row.kind==='can-ho'})).replace(/ /g,'-');
    const street=streets.get(slug);
    if (street) street.count++;
  }
  for (const street of streets.values()) street.pages.sort((a,b)=>b.items.length-a.items.length||a.category.localeCompare(b.category));
  return [...streets.values()].filter(s=>s.count>0).sort(compare).slice(0,10);
}
