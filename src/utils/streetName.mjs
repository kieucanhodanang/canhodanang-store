// Normalize only the grouping name; never mutate CMS addresses or entry IDs.
export const placeKey = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();

export function streetName(data, {allowProject = false} = {}) {
  if (data.project && !allowProject) return '';
  let name = String(data.address || '').split(',')[0].trim();
  // Explicit alley/house-number prefixes, not numbers embedded in street names.
  // Keep numbered street names, e.g. Nại Hiên Đông 9 and Mỹ Khê 8.
  const explicit = /^(?:(?:đường|mặt\s+tiền)\s+|(?:kiệt|hẻm|ngõ)\s+(?:k\s*)?(?:\d+[a-z]?(?:\/\d+[a-z]?)*\s*[-–:]?\s+)?|k\s*\d+[a-z]?(?:\/\d+[a-z]?)*\s*[-–:]?\s+|số\s+\d+[a-z]?(?:\/\d+[a-z]?)*\s+)+/iu;
  name = name.replace(explicit, '').trim();
  // A bare leading house number is also an address prefix (72 Hàm Nghi).
  // Do not reinterpret date-style street names as a house number + street.
  if (!/^\d{1,2}\s+th[aá]ng\s+\d{1,2}\b/iu.test(name)) {
    name = name.replace(/^\d+[a-z]?(?:\/\d+[a-z]?)*\s*[-–:]?\s+(?=\p{L})/iu, '').trim();
  }
  const key = placeKey(name);
  if (data.project && [data.project, data.manualProjectName].some(v=>placeKey(v)===key)) return '';
  if (/^ngo\b/.test(key) && !/^ngô\s/iu.test(name)) return '';
  if (!key || key.length < 4 || /^(kiet|hem|khu|lo|can|toa|phuong|xa|quan|huyen|du an|gan|mat tien|kdt|chung cu|\d+)\b/.test(key) || [data.ward,data.district,'Đà Nẵng'].some(v=>placeKey(v)===key)) return '';
  if (!/\p{L}/u.test(name) || /[;/]/.test(name)) return '';
  // Same normalized URL, but consistently display the correct street name.
  if (key === 'nguyen cong tru') return 'Nguyễn Công Trứ';
  return name;
}
