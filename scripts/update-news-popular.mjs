// Optional GA4 Data API; credentials stay in Actions secrets, never in dist.
import { createSign } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
const target='src/data/news-popular.json';
const empty={generatedAt:null,period:'last-30-complete-days',rows:[]};
const property=String(process.env.GA4_PROPERTY_ID||'').trim();
const raw=process.env.GA4_SERVICE_ACCOUNT_JSON;
const write=async value=>writeFile(target,JSON.stringify(value,null,2)+'\n');
if(!/^\d+$/.test(property)||!raw){await write(empty);console.log('GA4 news ranking not configured; showing editorial recommendations.');}
else try{
  const sa=JSON.parse(raw);
  if(!sa.client_email||!sa.private_key)throw Error('Invalid service account');
  const enc=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
  const now=Math.floor(Date.now()/1000);
  const unsigned=enc({alg:'RS256',typ:'JWT'})+'.'+enc({iss:sa.client_email,scope:'https://www.googleapis.com/auth/analytics.readonly',aud:'https://oauth2.googleapis.com/token',iat:now,exp:now+3600});
  const assertion=unsigned+'.'+createSign('RSA-SHA256').update(unsigned).sign(sa.private_key,'base64url');
  const tokenRes=await fetch('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion}),signal:AbortSignal.timeout(15000)});
  if(!tokenRes.ok)throw Error('OAuth '+tokenRes.status);
  const {access_token}=await tokenRes.json();
  const reportRes=await fetch('https://analyticsdata.googleapis.com/v1beta/properties/'+property+':runReport',{method:'POST',headers:{Authorization:'Bearer '+access_token,'Content-Type':'application/json'},body:JSON.stringify({dateRanges:[{startDate:'30daysAgo',endDate:'yesterday'}],dimensions:[{name:'pagePath'}],metrics:[{name:'screenPageViews'}],dimensionFilter:{filter:{fieldName:'pagePath',stringFilter:{matchType:'BEGINS_WITH',value:'/tin-tuc/'}}},orderBys:[{metric:{metricName:'screenPageViews'},desc:true}],limit:10000}),signal:AbortSignal.timeout(20000)});
  if(!reportRes.ok)throw Error('Data API '+reportRes.status);
  const report=await reportRes.json();
  const totals=new Map();
  for(const row of report.rows||[]){
    const path=String(row.dimensionValues?.[0]?.value||'').replace(/\/?$/,'/');
    const views=Number(row.metricValues?.[0]?.value);
    if(/^\/tin-tuc\/(?:[^/]+|(?:phong-thuy|thi-truong|du-an|ha-tang-quy-hoach|dau-tu|phap-ly|kinh-nghiem|can-ho|tho-cu)\/[^/]+)\/$/.test(path)&&Number.isFinite(views)&&views>0)totals.set(path,(totals.get(path)||0)+views);
  }
  const rows=[...totals].map(([path,views])=>({path,views})).sort((a,b)=>b.views-a.views);
  await write({generatedAt:new Date().toISOString(),period:empty.period,rows});
  console.log('GA4 news ranking refreshed: '+rows.length+' paths.');
}catch(error){await write(empty);console.warn('GA4 news ranking unavailable; using editorial fallback.');}
