import { streetName } from './streetName.mjs';
export function formatCardAddress(data, kind, projectName = '') {
  const clean = value => String(value ?? '').trim().replace(/^(?:phường|xã|quận|huyện)\s+/iu, '');
  const ward=clean(data.ward), district=clean(data.district);
  const wardLabel=ward ? (/^xã\s/iu.test(String(data.ward))?'Xã ':'Phường ')+ward : '';
  const project=String(projectName||'').trim().replace(/\s*[-–|,]\s*(?:TP\.?\s*)?Đà\s*Nẵng\s*$/iu,'').replace(/\s+Đà\s*Nẵng\s*$/iu,'').trim();
  const road=streetName({...data,project:undefined});
  const primary=kind==='can-ho'?project||road:road||project;
  const place=wardLabel?wardLabel+(district?' ('+district+')':''):district;
  return [primary,place].filter(Boolean).join(', ');
}
