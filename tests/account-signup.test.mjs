import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {chromium} from 'playwright';
import worker from '../worker.mjs';
test('signup config stays closed unless both gate and sitekey are ready',async()=>{
 const req=()=>new Request('https://academic-compass.org/api/auth-config');
 const env={ACCOUNT_TEST_READY:'true',AUTH_CAPTCHA_READY:'true',AUTH_TURNSTILE_SITEKEY:'test-sitekey'};
 const get=async e=>(await worker.fetch(req(),e)).json();
 assert.deepEqual(await get({}),{captcha:false,signup:false,sitekey:null});
 assert.equal((await get(env)).signup,false);
 assert.equal((await get({...env,PUBLIC_SIGNUP_READY:'true'})).signup,true);
 assert.equal((await get({...env,AUTH_TURNSTILE_SITEKEY:'',PUBLIC_SIGNUP_READY:'true'})).signup,false);
 assert.equal((await (await worker.fetch(new Request('https://preview.example/api/auth-config'),{...env,PUBLIC_SIGNUP_READY:'true'})).json()).signup,false);
});
test('bilingual mobile registration requires terms and a fresh CAPTCHA; signup sends PKCE verification parameters',async()=>{
 const root=resolve('public');const server=createServer(async(req,res)=>{try{const p=resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!p.startsWith(root+'/'))throw Error();res.setHeader('content-type',({'.html':'text/html','.js':'text/javascript','.css':'text/css'})[extname(p)]||'text/plain');res.end(await readFile(p))}catch{res.statusCode=404;res.end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox']});
 try{
 const context=await browser.newContext({viewport:{width:375,height:812}});const page=await context.newPage();const calls=[];
 await context.route('**/api/auth-config',r=>r.fulfill({json:{captcha:true,signup:true,sitekey:'fixture'}}));
 await context.route('https://challenges.cloudflare.com/**',r=>r.fulfill({contentType:'application/javascript',body:"window.turnstile={render:(selector,opts)=>{window.fixtureChallenge=opts;return 'fixture'},reset:()=>{}}"}));
 await context.route('https://*.supabase.co/**',async route=>{const req=route.request(),path=new URL(req.url()).pathname;const headers={'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,OPTIONS','access-control-allow-headers':'*','content-type':'application/json'};if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});if(path.endsWith('/signup')){calls.push(req.postDataJSON());return route.fulfill({headers,json:{id:'11111111-1111-4111-8111-111111111111',email:'fixture@example.invalid',aud:'authenticated',role:'authenticated',identities:[],user_metadata:{},app_metadata:{},created_at:'2026-01-01T00:00:00Z'}})}return route.fulfill({headers,json:{}})});
 await page.goto(base+'/account.html');await page.locator('#signup-toggle').waitFor({state:'visible'});await page.locator('#signup-toggle').click();await page.locator('#signup-email').fill('fixture@example.invalid');await page.locator('#signup-password').fill('Unique-fixture-password-123');
 await page.locator('#signup-form button').click();assert.equal(calls.length,0);await page.locator('#signup-terms').check();await page.locator('#signup-form button').click();assert.equal(calls.length,0);assert.match(await page.locator('#auth-challenge-status').textContent(),/security check/i);
 await page.evaluate(()=>window.fixtureChallenge.callback('test-captcha-token'));await page.locator('#lang-fi').click();assert.equal(await page.locator('#signup-toggle').textContent(),'Luo maksuton tili');assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await page.locator('#signup-form button').click();await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('vahvistusviestin'));assert.equal(calls.length,1);assert.equal(calls[0].email,'fixture@example.invalid');assert.equal(calls[0].gotrue_meta_security.captcha_token,'test-captcha-token');assert.ok(calls[0].code_challenge);assert.equal(await page.locator('#signup-password').inputValue(),'');
 }finally{await browser.close();server.close()}
});
