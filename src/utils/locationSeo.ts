import apartments from '../data/location-seo/can-ho.json';
import rentals from '../data/location-seo/cho-thue.json';
import land from '../data/location-seo/nha-dat-tho-cu.json';
import {flattenLocationProfiles} from './locationSeoDefaults.mjs';
export type LocationSeoProfile = {path:string;slug:string;seoTitle?:string;heading?:string;seoDescription?:string;intro?:string;focusKeyword?:string;secondaryKeywords?:string[];sections?:{heading:string;text:string}[];image?:string;imageAlt?:string;faq?:{question:string;answer:string}[]};
const profiles = flattenLocationProfiles({'can-ho':apartments,'cho-thue':rentals,'nha-dat-tho-cu':land}) as LocationSeoProfile[];
export function getLocationSeo(path:string){return profiles.find(p=>p.path===path);}
