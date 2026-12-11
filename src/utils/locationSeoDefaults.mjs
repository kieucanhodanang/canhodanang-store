// Shared defaults: generated pages and CMS persistence use the same identity.
export const locationProfilePath = record => '/' + record.category + '/' + (record.dimension === 'quan' ? '' : record.dimension + '/') + record.slug + '/';
export function defaultLocationProfile(record) {
  const place = (record.dimension === 'duong' ? 'đường ' : record.dimension === 'quan' ? 'quận cũ ' : 'phường ') + record.name;
  const label = record.category === 'nha-dat-tho-cu' ? 'Mua bán nhà đất' : record.category === 'can-ho' ? 'Căn hộ đang bán' : 'Bất động sản cho thuê';
  const heading = label + ' ' + place + ', Đà Nẵng';
  const local = record.name + ' Đà Nẵng';
  const qualified = place + ' Đà Nẵng';
  const keywords = record.category === 'nha-dat-tho-cu'
    ? ['bán nhà ' + local, 'bán đất ' + local, 'mua bán nhà đất ' + qualified, 'giá nhà đất ' + local]
    : record.category === 'can-ho'
      ? ['bán căn hộ ' + local, 'mua căn hộ ' + local, 'chung cư ' + local, 'giá căn hộ ' + local]
      : ['cho thuê nhà ' + local, 'cho thuê căn hộ ' + local, 'thuê nhà nguyên căn ' + local, 'bất động sản cho thuê ' + qualified];
  if (record.category === 'nha-dat-tho-cu' && record.dimension === 'duong') keywords.push('bán nhà kiệt ' + local, 'bán nhà mặt tiền ' + local);
  return {
    path: locationProfilePath(record), slug: record.slug,
    seoTitle: heading, heading,
    intro: 'Tham khảo danh sách ' + label.toLowerCase() + ' tại ' + place + ', Đà Nẵng. Xem giá chào, diện tích và thông tin từng bất động sản.',
    seoDescription: heading + '. Xem tin đăng, giá chào, diện tích và thông tin chi tiết để lựa chọn bất động sản phù hợp.',
    focusKeyword: keywords[0], secondaryKeywords: keywords.slice(1),
  };
}
export function mergeLocationProfiles(existing, records) {
  if (!existing || !Array.isArray(existing.profiles)) throw new Error('Invalid location SEO profiles');
  const profiles = existing.profiles.slice();
  const seen = new Map();
  for (const [i, profile] of profiles.entries()) {
    if (!profile || typeof profile.path !== 'string' || seen.has(profile.path)) throw new Error('Invalid or duplicate SEO profile path: ' + profile?.path);
    seen.set(profile.path, i);
  }
  for (const record of records) {
    const defaults = defaultLocationProfile(record);
    if (!seen.has(defaults.path)) {
      seen.set(defaults.path, profiles.length);
      profiles.push(defaults);
    } else {
      const i = seen.get(defaults.path);
      const old = profiles[i];
      if (old.slug != null && old.slug !== defaults.slug) throw new Error('SEO slug does not match location URL: ' + defaults.path);
      // Fill only missing fields, never replace editorial text (including explicit blanks).
      profiles[i] = {...defaults, ...old, path: defaults.path, slug: defaults.slug};
    }
  }
  return {...existing, profiles};
}

export const locationCategories = ['can-ho','cho-thue','nha-dat-tho-cu'];
export const locationDimensions = ['quan','phuong','duong'];
export const districtRecords = [{"category":"can-ho","dimension":"quan","slug":"son-tra","name":"Sơn Trà"},{"category":"can-ho","dimension":"quan","slug":"hai-chau","name":"Hải Châu"},{"category":"can-ho","dimension":"quan","slug":"thanh-khe","name":"Thanh Khê"},{"category":"can-ho","dimension":"quan","slug":"ngu-hanh-son","name":"Ngũ Hành Sơn"},{"category":"cho-thue","dimension":"quan","slug":"son-tra","name":"Sơn Trà"},{"category":"cho-thue","dimension":"quan","slug":"hai-chau","name":"Hải Châu"},{"category":"cho-thue","dimension":"quan","slug":"thanh-khe","name":"Thanh Khê"},{"category":"cho-thue","dimension":"quan","slug":"ngu-hanh-son","name":"Ngũ Hành Sơn"},{"category":"nha-dat-tho-cu","dimension":"quan","slug":"son-tra","name":"Sơn Trà"},{"category":"nha-dat-tho-cu","dimension":"quan","slug":"hai-chau","name":"Hải Châu"},{"category":"nha-dat-tho-cu","dimension":"quan","slug":"thanh-khe","name":"Thanh Khê"},{"category":"nha-dat-tho-cu","dimension":"quan","slug":"ngu-hanh-son","name":"Ngũ Hành Sơn"}];
export function profileIdentity(path) {
  const m = String(path || '').match(/^\/(can-ho|cho-thue|nha-dat-tho-cu)\/(?:(phuong|duong)\/)?([a-z0-9]+(?:-[a-z0-9]+)*)\/$/);
  if (!m) throw new Error('Invalid SEO profile path: '+path);
  return {category:m[1],dimension:m[2]||'quan',slug:m[3]};
}
export function splitLocationProfiles(profiles) {
  const groups = Object.fromEntries(locationCategories.map(category=>[category,{category,quan:[],phuong:[],duong:[]}]));
  const seen = new Set();
  for(const p of profiles){
    const id=profileIdentity(p.path);
    if(seen.has(p.path)||p.slug!==id.slug)throw new Error('Duplicate or invalid profile: '+p.path);
    seen.add(p.path);groups[id.category][id.dimension].push(p);
  }
  return groups;
}
export function flattenLocationProfiles(groups) {
  const all=[];
  for(const category of locationCategories){
    const group=groups[category];
    if(!group||group.category!==category)throw new Error('Invalid SEO category '+category);
    for(const dim of locationDimensions){
      const rows=group[dim]??[];
      if(!Array.isArray(rows))throw new Error('Invalid SEO group '+category+'/'+dim);
      for(const p of rows){
        const id=profileIdentity(p.path);
        if(id.category!==category||id.dimension!==dim||id.slug!==p.slug)throw new Error('Profile in wrong group '+p.path);
        all.push(p);
      }
    }
  }
  splitLocationProfiles(all);
  return all;
}
