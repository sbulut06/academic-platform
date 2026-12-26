import assert from 'node:assert/strict'; import worker from '../worker.mjs';
const fallback={ASSETS:{fetch:async()=>new Response('existing site')}};
assert.equal((await worker.fetch(new Request('https://www.academic-compass.org/path?q=1'),fallback)).headers.get('location'),'https://academic-compass.org/path?q=1');
assert.equal((await worker.fetch(new Request('https://academic-platform.sbulut1923.workers.dev/'),fallback)).status,200);
assert.deepEqual(await (await worker.fetch(new Request('https://academic-compass.org/api/contact-config'),fallback)).json(),{enabled:false,emailReady:false,sitekey:null});
assert.equal((await worker.fetch(new Request('https://academic-compass.org/api/contact',{method:'POST'}),fallback)).status,503);
let sent=0; const env={...fallback,EMAIL:{send:async()=>{sent++}},CONTACT_EMAIL:'verified@example.invalid',TURNSTILE_SECRET:'mock',TURNSTILE_SITEKEY:'mock',CONTACT_READY:'true'};
const req=(data,origin='https://academic-compass.org')=>new Request('https://academic-compass.org/api/contact',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(data)});
let data={kind:'general',email:'test@example.invalid',message:'Example test message',url:'',website:'',token:'mock'};
assert.equal((await worker.fetch(req(data,'https://other.invalid'),env)).status,403);
assert.equal((await worker.fetch(req({...data,website:'spam'}),env)).status,400);
assert.equal((await worker.fetch(req({...data,url:'http://example.invalid'}),env)).status,400);
globalThis.fetch=async()=>new Response(JSON.stringify({success:false}));assert.equal((await worker.fetch(req(data),env)).status,403);assert.equal(sent,0);
globalThis.fetch=async()=>new Response(JSON.stringify({success:true,hostname:'other.invalid',action:'contact'}));assert.equal((await worker.fetch(req(data),env)).status,403);assert.equal(sent,0);
globalThis.fetch=async()=>new Response(JSON.stringify({success:true,hostname:'academic-compass.org',action:'contact'}));assert.equal((await worker.fetch(req(data),env)).status,200);assert.equal(sent,1);assert.equal((await worker.fetch(req({...data,kind:'feedback'}),env)).status,200);assert.equal(sent,2);
assert.equal((await worker.fetch(req({...data,message:'x'.repeat(13000)}),env)).status,400);
for(const path of ['/account','/account.html','/account.js','/account/'])assert.equal((await worker.fetch(new Request('https://academic-compass.org'+path),fallback)).status,404);
assert.equal((await worker.fetch(new Request('https://academic-compass.org/account.html'),{...fallback,ACCOUNT_TEST_READY:'true'})).status,200);
assert.equal((await worker.fetch(new Request('https://academic-platform.sbulut1923.workers.dev/account.html'),{...fallback,ACCOUNT_TEST_READY:'true'})).status,404);
console.log('Contact, redirect and closed-account gate tests passed');

// The deployed CSP must permit Turnstile's script, challenge iframe and verification requests.
const staticHeaders=(await import('node:fs/promises')).readFile(new URL('../public/_headers',import.meta.url),'utf8');
const csp=await staticHeaders;
assert.match(csp,/script-src[^;]*https:\/\/challenges\.cloudflare\.com/);
assert.match(csp,/connect-src[^;]*https:\/\/challenges\.cloudflare\.com/);
assert.match(csp,/frame-src https:\/\/challenges\.cloudflare\.com/);
for (const [path,env] of [['/contact.html',fallback],['/account.html',{...fallback,ACCOUNT_TEST_READY:'true'}]]) {
 const response=await worker.fetch(new Request('https://academic-compass.org'+path),env);
 const policy=response.headers.get('content-security-policy')||'';
 assert.match(policy,/script-src[^;]*https:\/\/challenges\.cloudflare\.com/);
 assert.match(policy,/connect-src[^;]*https:\/\/challenges\.cloudflare\.com/);
 assert.match(policy,/frame-src https:\/\/challenges\.cloudflare\.com/);
}

// Both privacy languages must identify the actual correspondence processor.
const privacy=(await import('node:fs/promises')).readFile(new URL('../public/privacy.html',import.meta.url),'utf8');
const notice=await privacy;
assert.match(notice,/private Academic Compass inbox hosted by Resend/);
assert.match(notice,/Resendin ylläpitämään Academic Compassin yksityiseen postilaatikkoon/);
assert.doesNotMatch(notice,/owner's Gmail inbox|ylläpitäjän Gmail-postilaatikko/);


// The production domain receives HSTS on static, API, redirect and dynamic responses.
for(const path of ['/','/account','/api/auth-config','/api/nonexistent','/opportunities/invalid%20id']){
 const result=await worker.fetch(new Request('https://academic-compass.org'+path),{...fallback,ACCOUNT_TEST_READY:'true'});
 assert.equal(result.headers.get('strict-transport-security'),'max-age=31536000');
 assert.equal(result.headers.get('x-frame-options'),'DENY');
 assert.equal(result.headers.get('x-content-type-options'),'nosniff');
 if(path==='/account'){assert.equal(result.headers.get('referrer-policy'),'no-referrer');assert.equal(result.headers.get('cache-control'),'no-store');}
}
const canonical=await worker.fetch(new Request('https://www.academic-compass.org/'),fallback);assert.equal(canonical.headers.get('strict-transport-security'),'max-age=31536000');
const preview=await worker.fetch(new Request('https://academic-platform.sbulut1923.workers.dev/'),fallback);assert.equal(preview.headers.get('strict-transport-security'),null);
