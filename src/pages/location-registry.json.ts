import { locationGroups } from '../utils/locationGroups';
export async function GET(){const groups=await locationGroups();return new Response(JSON.stringify(groups.map(({items,...record})=>record),null,2)+'\n',{headers:{'Content-Type':'application/json'}});}
