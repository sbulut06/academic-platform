import { opportunityRoute } from './src/opportunity-route.mjs';
import { sendWeeklyReport } from './src/weekly-report.mjs';
const DOMAIN='academic-compass.org';
const kinds=new Set(['general','opportunity','report','privacy','support','partnership','feedback']);
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const enabled=e=>Boolean(e.EMAIL&&e.CONTACT_EMAIL&&e.TURNSTILE_SECRET&&e.TURNSTILE_SITEKEY&&e.CONTACT_READY==='true');
async function boundedBody(req){const reader=req.body?.getReader();if(!reader)throw Error();let size=0;const chunks=[];while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>12000){await reader.cancel();throw Error()}chunks.push(value)}const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length}return JSON.parse(new TextDecoder().decode(bytes))}
async function handleRequest(req,env){const u=new URL(req.url);
if(u.hostname==='www.'+DOMAIN){u.hostname=DOMAIN;u.protocol='https:';return Response.redirect(u.toString(),308)}
const opportunity=await opportunityRoute(req);if(opportunity)return opportunity;
const accountPath=/^\/account(?:\.html|\.js|\/)?$/i.test(u.pathname);
if(accountPath&&(env.ACCOUNT_TEST_READY!=='true'||u.hostname!==DOMAIN))return new Response('Not found',{status:404,headers:{'Cache-Control':'no-store','X-Robots-Tag':'noindex'}});
if(u.pathname==='/api/auth-config'){if(req.method!=='GET')return json({error:'method'},405);const captcha=u.hostname===DOMAIN&&env.ACCOUNT_TEST_READY==='true'&&env.AUTH_CAPTCHA_READY==='true'&&Boolean(env.AUTH_TURNSTILE_SITEKEY);return json({captcha,signup:captcha&&env.PUBLIC_SIGNUP_READY==='true',sitekey:captcha?env.AUTH_TURNSTILE_SITEKEY:null})}
if(u.pathname==='/api/contact-config'){if(req.method!=='GET')return json({error:'method'},405);return json({enabled:enabled(env)&&u.hostname===DOMAIN,emailReady:env.CONTACT_READY==='true',sitekey:enabled(env)&&u.hostname===DOMAIN?env.TURNSTILE_SITEKEY:null})}
if(u.pathname==='/api/contact'){if(req.method!=='POST')return json({error:'method'},405);if(!enabled(env)||u.hostname!==DOMAIN)return json({error:'unavailable'},503);if(req.headers.get('Origin')!=='https://'+DOMAIN||!req.headers.get('Content-Type')?.startsWith('application/json'))return json({error:'request'},403);let d;try{d=await boundedBody(req)}catch{return json({error:'body'},400)}
if(!d||typeof d!=='object'||d.website||!kinds.has(d.kind)||typeof d.email!=='string'||d.email.length>254||!/^[^\s@\r\n]+@[^\s@\r\n]+\.[^\s@\r\n]+$/.test(d.email)||typeof d.message!=='string'||d.message.trim().length<10||d.message.length>3000||typeof d.token!=='string'||!d.token||d.token.length>2048||typeof d.url!=='string'||d.url.length>1000)return json({error:'invalid'},400);
if(d.url){try{if(new URL(d.url).protocol!=='https:')throw Error()}catch{return json({error:'url'},400)}}
try{const verify=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({secret:env.TURNSTILE_SECRET,response:d.token}),signal:AbortSignal.timeout(8000)});if(!verify.ok)return json({error:'challenge'},403);const v=await verify.json();if(v.success!==true||v.hostname!==DOMAIN||v.action!=='contact')return json({error:'challenge'},403);
await env.EMAIL.send({to:env.CONTACT_EMAIL,from:'contact@'+DOMAIN,subject:'Academic Compass: '+d.kind,text:'Reply to: '+d.email+'\nOfficial URL: '+d.url+'\n\n'+d.message});return json({ok:true});
}catch{return json({error:'delivery'},502)}}
if(u.pathname.startsWith('/api/'))return json({error:'not_found'},404);
const response=await env.ASSETS.fetch(req);if(accountPath){const headers=new Headers(response.headers);headers.set('Cache-Control','no-store');headers.set('X-Robots-Tag','noindex, nofollow');headers.set('Content-Security-Policy',"default-src 'self'; script-src 'self' https://challenges.cloudflare.com; style-src 'self'; frame-src https://challenges.cloudflare.com; connect-src 'self' https://challenges.cloudflare.com https://nqvjqnrgmqtfgjsxrllk.supabase.co; img-src 'self' data:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'");return new Response(response.body,{status:response.status,headers})}if(u.pathname==='/contact.html'||u.pathname==='/contact'){const headers=new Headers(response.headers);headers.set('Content-Security-Policy',"default-src 'self'; script-src 'self' https://challenges.cloudflare.com; style-src 'self'; frame-src https://challenges.cloudflare.com; connect-src 'self' https://challenges.cloudflare.com https://nqvjqnrgmqtfgjsxrllk.supabase.co; img-src 'self' data:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'");return new Response(response.body,{status:response.status,headers})}return response;
}

export default {
 async scheduled(event,env){await sendWeeklyReport(event,env)},
 async fetch(req,env){
  const u=new URL(req.url);
  const response=await handleRequest(req,env);
  const headers=new Headers(response.headers);
  // Apply consistent browser protections to Worker-generated and static responses.
  const baseline={'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Permissions-Policy':'camera=(), microphone=(), geolocation=()','Referrer-Policy':'strict-origin-when-cross-origin'};
  for(const [name,value] of Object.entries(baseline))if(!headers.has(name))headers.set(name,value);
  if(u.protocol==='https:'&&(u.hostname===DOMAIN||u.hostname==='www.'+DOMAIN))headers.set('Strict-Transport-Security','max-age=31536000');
  if(/^\/account(?:\.html|\.js|\/)?$/i.test(u.pathname))headers.set('Referrer-Policy','no-referrer');
  return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
 }
};
