import {marked} from 'marked';
import sanitize from 'sanitize-html';
import {placeKey} from './streetName.mjs';

export function roadHtml(body) {
  return sanitize(marked.parse(body || '', {async:false,gfm:true}), {
    allowedTags:['p','br','strong','em','del','a','ul','ol','li','blockquote','table','thead','tbody','tr','th','td','h2','h3','h4','code','img'],
    allowedAttributes:{a:['href','title'],img:['src','alt','title','loading']},
    allowedSchemes:['https','http'],allowProtocolRelative:false,
    transformTags:{img:sanitize.simpleTransform('img',{loading:'lazy'})},
    exclusiveFilter: frame=>frame.tag==='img' && (!frame.attribs.alt?.trim() || !frame.attribs.src)
  });
}

export function matchesAlley(data, number, road) {
  const id=String(number).trim().toLowerCase();
  if (!/^\d+[a-z]?(?:\/\d+[a-z]?)*$/.test(id)) return false;
  return [data.address,data.title].some(value=>{
    const match=String(value||'').match(/(?:^|\s)(?:kiệt\s+(?:k\s*)?|hẻm\s+|k\s*)(\d+[a-z]?(?:\/\d+[a-z]?)*)\s+(.+)/iu);
    return match && match[1].toLowerCase()===id && (' '+placeKey(match[2])+' ').startsWith(' '+placeKey(road)+' ');
  });
}

export function meters(value) {
  const s=String(value??'').trim();
  return /^\d+(?:[.,]\d+)?(?:\s*[-–—]\s*\d+(?:[.,]\d+)?)?$/.test(s)
    ? s.replaceAll('.',',')+' m' : s;
}
