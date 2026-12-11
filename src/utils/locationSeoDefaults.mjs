// Shared defaults: generated pages and CMS persistence use the same identity.
export const locationProfilePath = record => '/' + record.category + '/' + record.dimension + '/' + record.slug + '/';
export function defaultLocationProfile(record) {
  const place = (record.dimension === 'duong' ? 'đường ' : 'phường ') + record.name;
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
