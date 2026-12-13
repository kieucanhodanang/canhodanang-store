import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
import { covers } from '../src/utils/socialCovers.mjs';
const icons={
 compass:'<circle cx="0" cy="0" r="142"/><circle cx="0" cy="0" r="110"/><path d="M0 -142V-115M142 0H115M0 142V115M-142 0H-115M0 -100L30 0L0 100L-30 0Z"/><path d="M0 -100L30 0L0 18L-30 0Z" fill="#d9b476"/>',
 news:'<rect x="-115" y="-130" width="230" height="260" rx="12"/><rect x="-82" y="-91" width="164" height="64" rx="5"/><path d="M-82 10H82M-82 48H82M-82 86H20"/>',
 buildings:'<path d="M-140 125H140M-115 125V-45H-45V125M-45 125V-140H45V125M45 125V-80H120V125M-18 -103H18M-18 -60H18M-18 -17H18M-18 26H18M-18 69H18M-95 -10H-65M-95 35H-65M75 -45H94M75 0H94M75 45H94"/>',
 house:'<path d="M-140 -15L0 -135L140 -15M-108 -42V122H108V-42M-30 122V25H30V122M-78 0H-50V35H-78ZM50 0H78V35H50Z"/>',
 chart:'<path d="M-125 -120V125H130M-90 90V35H-50V90ZM-20 90V-5H20V90ZM50 90V-65H90V90ZM-100 -15L-35 -55L15 -40L105 -120M55 -120H105V-70"/>',
 road:'<path d="M-130 135L-42 -135H42L130 135M0 -115V-70M0 -38V10M0 42V90M-130 -45H-75M75 -45H130"/>',
 document:'<path d="M-104 -135H48L104 -78V135H-104ZM48 -135V-78H104M-65 -30H65M-65 10H65M-65 50H65M-65 90H20"/>',
 key:'<circle cx="-62" cy="-48" r="77"/><circle cx="-62" cy="-48" r="24"/><path d="M-9 9L120 138M44 62L79 27M79 97L114 62"/>'
};
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
await mkdir('public/social-covers',{recursive:true});
for(const [key,c] of Object.entries(covers)){
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630"><defs><linearGradient id="bg"><stop stop-color="#102b43"/><stop offset="1" stop-color="#21536a"/></linearGradient></defs><rect width="1200" height="630" fill="url(#bg)"/><rect x="40" y="40" width="1120" height="550" rx="22" fill="none" stroke="#d9b476" stroke-opacity=".5" stroke-width="2"/><circle cx="965" cy="315" r="218" fill="#ffffff" fill-opacity=".035"/><circle cx="965" cy="315" r="186" fill="none" stroke="#d9b476" stroke-opacity=".25"/><g transform="translate(965 315)" fill="none" stroke="#d9b476" stroke-width="8" stroke-linecap="round" stroke-linejoin="round">'+icons[c.icon]+'</g><g font-family="DejaVu Sans, sans-serif"><text x="80" y="115" font-size="26" font-weight="bold" fill="#e8c88f">CĂN HỘ ĐÀ NẴNG</text><rect x="80" y="151" width="88" height="5" fill="#d9b476"/>'+c.title.map((line,i)=>'<text x="80" y="'+(261+i*81)+'" font-size="'+(line.length>22?48:58)+'" font-weight="bold" fill="#ffffff">'+esc(line)+'</text>').join('')+'<text x="80" y="409" font-size="25" fill="#e0ebee">'+esc(c.sub)+'</text><text x="80" y="544" font-size="23" fill="#d9b476">canhodanang.store</text></g></svg>';
 await sharp(Buffer.from(svg)).jpeg({quality:88,mozjpeg:true}).toFile('public/social-covers/'+key+'.jpg');
}
console.log('Generated '+Object.keys(covers).length+' topic social covers.');
