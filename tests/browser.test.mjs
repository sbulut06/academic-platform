import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {createRequire} from 'node:module'; const {chromium}=createRequire(import.meta.url)('playwright');
const root=resolve('public');const rows=[
{id:'nl1',title:'Dutch humanities',title_fi:'Alankomaiden humanistiset tieteet',country:'Netherlands',tags:['ford:6'],category:'career'},
{id:'nl2',title:'Dutch interdisciplinary',country:'Netherlands',tags:['ford:all'],category:'school'},
{id:'fi1',title:'Finnish physics',country:'Finland',tags:['ford:1'],category:'career'},
{id:'fi2',title:'Unknown field',country:'Finland',tags:[],category:'funding'}].map(o=>({...o,organizer:'Fixture University',summary:'Test fixture',source_url:'https://example.invalid/',deadline:'2099-01-01',source_checked_at:'2026-12-23'}));
const server=createServer(async(req,res)=>{try{const pathname=new URL(req.url,'http://localhost').pathname;if(pathname==='/api/contact-config'){res.setHeader('content-type','application/json');return res.end(JSON.stringify({enabled:false}))};const path=resolve(root,'.'+(pathname==='/'?'/index.html':pathname));if(!path.startsWith(root+'/'))throw Error();res.setHeader('content-type',({'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css'})[extname(path)]||'text/plain');res.end(await readFile(path))}catch{res.statusCode=404;res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox']});
test('desktop and mobile filters, language, saved records, contact and privacy',async()=>{try{for(const width of [1280,768,375,320]){const page=await browser.newPage({viewport:{width,height:900}});const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route('https://*.supabase.co/rest/v1/ac_opportunities*',r=>r.fulfill({json:rows,headers:{'access-control-allow-origin':'*'}}));await page.goto(base);assert.equal(await page.locator('link[rel=icon]').getAttribute('href'),'/favicon.svg');assert.equal(await page.getByText('Independent initiative · Finland',{exact:true}).count(),0);assert.equal((await page.request.get(base+'/favicon.svg')).status(),200);await page.waitForFunction(()=>document.querySelector('#result-count').textContent==='4 opportunities');
const sizes=await page.evaluate(()=>['#query','#country','#field-filter','#sort','#reset'].map(sel=>{const el=document.querySelector(sel),r=el.getBoundingClientRect();return {sel,height:r.height,top:r.top,width:r.width}}));assert(sizes.every(s=>Math.abs(s.height-44)<1),'equal control heights '+JSON.stringify(sizes));if(width>=1000)assert(sizes.every(s=>Math.abs(s.top-sizes[0].top)<1),'desktop controls aligned '+JSON.stringify(sizes));const arrows=await page.evaluate(()=>['#country','#field-filter summary','#sort'].map(sel=>getComputedStyle(document.querySelector(sel)).backgroundImage));assert(arrows.every(a=>a===arrows[0]&&a!=='none'),'uniform arrows '+JSON.stringify(arrows));
const count=async n=>assert.equal(await page.locator('#cards article').count(),n);
await page.locator('#country').selectOption('Netherlands');await count(2);
await page.locator('#field-filter summary').click();await page.locator('#field-6').check();await count(2);
await page.locator('#field-1').check();await count(2);
await page.locator('#field-all').click();await count(2);
assert.equal(await page.locator('#field-count').innerText(),'All research fields');
await page.locator('#query').fill('humanities');await count(1);
await page.locator('#reset').click();await count(4);
await page.locator('#field-filter summary').click();await page.locator('#field-1').check();await count(2);
await page.locator('#lang-fi').click();assert.equal(await page.locator('#field-count').innerText(),'Luonnontieteet');await count(2);
await page.locator('#reset').click();await count(4);
await page.locator('#lang-en').click();await page.locator('#cards article').first().getByRole('button',{name:'Save'}).click();await page.locator('#journey').click();await count(1);await page.locator('#discover').click();await count(4);
const overflow=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,offenders:[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1&&e.getBoundingClientRect().width>0).slice(0,8).map(e=>[e.tagName,e.id,e.className,e.getBoundingClientRect().right])}));assert(overflow.scroll<=width,'horizontal overflow '+JSON.stringify(overflow));
await page.goto(base+'/contact.html');await page.waitForFunction(()=>document.querySelector('#setup').textContent==='Please contact us by email.');assert.equal(await page.locator('a[href^="mailto:"]').count(),1);assert.equal(await page.locator('a[href^="mailto:"]').innerText(),'contact@academic-compass.org');assert.equal(await page.locator('#contact-form').isVisible(),false);
await page.route(base+'/api/contact-config',r=>r.fulfill({json:{enabled:true,sitekey:'fixture'}}));await page.route('https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit',r=>r.fulfill({contentType:'text/javascript',body:`window.turnstile={render(s,c){window.widgetOptions=c;c.callback('fixture-token');return 1},reset(){}}`}));await page.route(base+'/api/contact',r=>r.fulfill({json:{ok:true}}));await page.reload();await page.locator('#contact-form').waitFor({state:'visible'});assert.equal(await page.evaluate(()=>window.widgetOptions.theme),'light');assert.equal(await page.evaluate(()=>window.widgetOptions.size),width<=420?'compact':'normal');await page.getByRole('textbox',{name:'Your email'}).fill('tester@example.invalid');await page.getByRole('textbox',{name:'Message'}).fill('Fixture contact message');await page.getByRole('button',{name:'Send message'}).click();await page.waitForFunction(()=>document.querySelector('#result').textContent==='Message sent. Thank you.');assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'contact overflow '+width);
await page.goto(base+'/privacy.html');assert(await page.locator('#en').isVisible());await page.locator('#lang-fi').click();assert(await page.locator('#fi').isVisible());assert.deepEqual(errors,[]);await page.close();}}finally{await browser.close();server.close()}});

