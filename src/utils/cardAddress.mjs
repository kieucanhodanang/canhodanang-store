import { streetName } from './streetName.mjs';
export function showOldDistrictPrefix(pathname) {
  return ['/can-ho', '/cho-thue', '/nha-dat-tho-cu'].includes(pathname.replace(/\/+$/, ''));
}
export function oldDistrictLabel(value) {
  const name = String(value ?? '').trim();
  return !name || /^(?:quận|huyện)\s+/iu.test(name) ? name : 'Quận ' + name;
}
export function formatCardAddress(data, kind, projectName = '', prefixOldDistrict = false) {
  const clean = value => String(value ?? '').trim().replace(/^(?:phường|xã|quận|huyện)\s+/iu, '');
  const ward=clean(data.ward), district=clean(data.district);
  const wardLabel=ward ? (/^xã\s/iu.test(String(data.ward))?'Xã ':'Phường ')+ward : '';
  const project=String(projectName||'').trim().replace(/\s*[-–|,]\s*(?:TP\.?\s*)?Đà\s*Nẵng\s*$/iu,'').replace(/\s+Đà\s*Nẵng\s*$/iu,'').trim();
  const road=streetName({...data,project:undefined});
  const primary=kind==='can-ho'?project||road:road||project;
  const districtLabel=prefixOldDistrict && district ? oldDistrictLabel(data.district) : district;
  const place=wardLabel?wardLabel+(districtLabel?' ('+districtLabel+')':''):districtLabel;
  return [primary,place].filter(Boolean).join(', ');
}
