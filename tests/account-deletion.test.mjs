import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {chromium} from 'playwright';
const root=resolve('public');
const server=createServer(async(req,res)=>{try{const p=resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!p.startsWith(root+'/'))throw Error();res.setHeader('content-type',({'.html':'text/html','.js':'text/javascript','.css':'text/css'})[extname(p)]||'text/plain');res.end(await readFile(p))}catch{res.statusCode=404;res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port;
const id='11111111-1111-4111-8111-111111111111',user={id,email:'fixture@example.invalid',aud:'authenticated',role:'authenticated',app_metadata:{provider:'email'},user_metadata:{},created_at:'2026-01-01T00:00:00Z'};
const enc=x=>Buffer.from(JSON.stringify(x)).toString('base64url'),jwt=enc({alg:'HS256',typ:'JWT'})+'.'+enc({sub:id,exp:Math.floor(Date.now()/1000)+3600,role:'authenticated',aud:'authenticated'})+'.fixture';
test('Deletion modal: cancellation, admin protection, reauth, Finnish, exact confirmation, cleanup',async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox']});
 try{
 const context=await browser.newContext({viewport:{width:375,height:812}}),page=await context.newPage();
 let phase='reauth',logins=0,deleted=false,failDelete=true;const calls=[],errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await context.route('https://*.supabase.co/**',async route=>{
  const r=route.request(),path=new URL(r.url()).pathname,method=r.method();
  const headers={'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,PATCH,DELETE,OPTIONS','access-control-allow-headers':'*','content-type':'application/json'};
  if(method==='OPTIONS')return route.fulfill({status:204,headers});
  let body=[];
  if(path.endsWith('/token')){logins++;if(logins>1&&phase==='begun')phase='ready';body={access_token:jwt,refresh_token:'fixture-refresh',expires_in:3600,token_type:'bearer',user}}
  else if(path.endsWith('/user')){if(deleted)return route.fulfill({status:403,headers,json:{message:'User not found'}});body=user}
  else if(path.endsWith('/ac_profiles'))body={field:'Sociology',career_stage:'doctoral',preferred_country:'Finland',language:'en'};
  else if(path.endsWith('/ac_admin_overview'))body=null;
  else if(path.endsWith('/ac_account_deletion')){const p=r.postDataJSON();calls.push(p);if(p.action==='begin'){phase='begun';body='reauth'}else if(p.action==='status')body=phase==='begun'?'reauth':phase;else if(p.action==='delete'){assert.equal(p.confirmation,'DELETE');assert.equal(phase,'ready');if(failDelete){failDelete=false;return route.fulfill({status:500,headers,json:{message:'fixture error'}})}deleted=true;body='deleted'}}
  else if(path.endsWith('/logout'))return route.fulfill({status:204,headers});
  return route.fulfill({headers,json:body})
 });
 const login=async()=>{await page.locator('#email').fill(user.email);await page.locator('#password').fill('mock-password-123');await page.locator('#email-login button').click();await page.locator('#dashboard').waitFor({state:'visible'})};
 await page.goto(base+'/account.html');await page.locator('#signin').waitFor({state:'visible'});await login();
 phase='protected';await page.locator('#delete-account').click();await page.waitForFunction(()=>document.querySelector('#delete-note').textContent.includes('Administrator'));assert.equal(await page.locator('#delete-submit').isVisible(),false);await page.locator('#delete-cancel').click();
 phase='reauth';await page.locator('#delete-account').click();await page.locator('#delete-reauth').waitFor({state:'visible'});await page.keyboard.press('Escape');assert.equal(await page.locator('#delete-dialog').isVisible(),false);assert.equal(calls.filter(x=>x.action==='delete').length,0);
 await page.locator('#delete-account').click();await page.locator('#delete-reauth').click();await page.locator('#signin').waitFor({state:'visible'});await login();
 await page.locator('#delete-confirm').waitFor({state:'visible'});assert.equal(await page.locator('#delete-submit').isDisabled(),true);
 await page.locator('#delete-cancel').click();await page.locator('#lang-fi').click();await page.locator('#delete-account').click();await page.locator('#delete-confirm').waitFor({state:'visible'});assert.equal(await page.locator('#delete-title').textContent(),'Poistetaanko tilisi?');assert(await page.locator('#delete-dialog').evaluate(e=>e.scrollWidth<=e.clientWidth));
 await page.locator('#delete-confirm').fill('delete');assert.equal(await page.locator('#delete-submit').isDisabled(),true);await page.locator('#delete-confirm').fill('DELETE');await page.locator('#delete-submit').click();await page.waitForFunction(()=>document.querySelector('#delete-note').textContent.includes('Pyyntöä ei voitu'));assert.equal(deleted,false);await page.locator('#delete-cancel').click();
 await page.locator('#delete-account').click();await page.locator('#delete-confirm').fill('DELETE');await page.evaluate(()=>localStorage.setItem('ac2-saved','{"fixture":"saved"}'));await page.locator('#delete-submit').click();await page.locator('#signin').waitFor({state:'visible'});await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('pysyvästi'));assert.equal(deleted,true);assert.equal(await page.evaluate(()=>localStorage.getItem('ac2-saved')),null);assert.equal(await page.evaluate(()=>localStorage.getItem('ac-closed-session-v1')),null);assert.deepEqual(errors,[]);
 }finally{await browser.close();server.close()}
});
