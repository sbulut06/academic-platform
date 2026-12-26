const API='https://nqvjqnrgmqtfgjsxrllk.supabase.co/rest/v1/ac_opportunities';
const KEY='sb_publishable_U2qh0W7XBPugUmIZEgLt1w_OrP5KwFk';
const DOMAIN='academic-compass.org';
const localTime=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Helsinki',weekday:'short',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
function localParts(timestamp){return Object.fromEntries(localTime.formatToParts(new Date(timestamp)).map(x=>[x.type,x.value]));}
function dateOffset(date,days){const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10);}
async function count(filters,request){
 const url=new URL(API);url.searchParams.set('select','id');url.searchParams.set('limit','1');
 for(const [key,value] of filters)url.searchParams.append(key,value);
 const res=await request(url.toString(),{headers:{apikey:KEY,Prefer:'count=exact'},signal:AbortSignal.timeout(8000)});
 if(!res.ok)throw Error('Weekly public count unavailable');
 const total=res.headers.get('content-range')?.match(/\/(\d+)$/)?.[1];
 if(total===undefined)throw Error('Weekly count missing');
 return Number(total);
}
export async function sendWeeklyReport(event,env,request=fetch){
 const p=localParts(event.scheduledTime);
 if(p.weekday!=='Mon'||p.hour!=='08'||p.minute!=='15')return {skipped:'outside Helsinki schedule'};
 if(env.CONTACT_READY!=='true'||!env.EMAIL||!env.CONTACT_EMAIL)throw Error('Verified report destination unavailable');
 const today=p.year+'-'+p.month+'-'+p.day;
 const active=[['review_status','eq.published'],['deadline','gte.'+today]];
 const [total,closing,newlyChecked]=await Promise.all([
 count(active,request),
 count([...active,['deadline','lte.'+dateOffset(today,7)]],request),
 count([...active,['source_checked_at','gte.'+dateOffset(today,-7)+'T00:00:00Z']],request)
 ]);
 // Only aggregate public listing data is sent to the existing verified owner address.
 await env.EMAIL.send({to:env.CONTACT_EMAIL,from:'contact@'+DOMAIN,subject:'Academic Compass weekly report – '+today,text:[
 'Academic Compass | Weekly catalogue report',today+' (Europe/Helsinki)','',
 'Published opportunities with upcoming dated deadlines: '+total,
 'Closing within the next 7 days: '+closing,
 'Active opportunities whose source was checked in the last 7 days: '+newlyChecked,
 '', 'Review queue and private metrics: use the existing authorised Supabase project dashboard; no public admin page.',
 'Counts describe the public catalogue; no visitor or account information is included.'
 ].join('\n')});
 return {sent:true};
}
