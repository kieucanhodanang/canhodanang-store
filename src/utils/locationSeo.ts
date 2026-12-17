import apartments from '../data/location-seo/can-ho.json';
import rentals from '../data/location-seo/cho-thue.json';
import land from '../data/location-seo/nha-dat-tho-cu.json';
import {flattenLocationProfiles} from './locationSeoDefaults.mjs';
type RoadPhoto = {image?:string;imageAlt?:string;caption?:string};
export type RoadContent = {
  road?:Record<string,string>;
  autoPriceFaq?:boolean;
  editedOn?:string;
  market?:{date?:string;source?:string;rows?:{label:string;low:string;high?:string;unit?:string}[]};
  roadBlocks?:(RoadPhoto & {layout?:string;h2?:string;h3?:string;body?:string})[];
  alleys?:(RoadPhoto & {number:string;width?:string;text?:string})[];
  nearbyRoads?:string[];
};
export type LocationSeoProfile = RoadContent & {path:string;slug:string;seoTitle?:string;heading?:string;seoDescription?:string;intro?:string;focusKeyword?:string;secondaryKeywords?:string[];sections?:{heading:string;text:string}[];image?:string;imageAlt?:string;faq?:{question:string;answer:string}[]};
const profiles = flattenLocationProfiles({'can-ho':apartments,'cho-thue':rentals,'nha-dat-tho-cu':land}) as LocationSeoProfile[];
export function getLocationSeo(path:string){return profiles.find(p=>p.path===path);}
