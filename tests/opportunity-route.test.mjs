import test from 'node:test';import assert from 'node:assert/strict';import {opportunityRoute} from '../src/opportunity-route.mjs';const row={id:'example',title:'<script>test</script>',title_fi:'Suomi',summary:'Description',source_url:'javascript:alert(1)'};const mock=async()=>Response.json([row]);test('detail escapes content and rejects unsafe source',async()=>{const r=await opportunityRoute(new Request('https://academic-compass.org/opportunities/example'),mock);assert.equal(r.status,200);const h=await r.text();assert.ok(h.includes('&lt;script&gt;'));assert.ok(!h.includes('javascript:alert'));assert.ok(h.includes('rel="canonical"'))});test('missing and unavailable differ',async()=>{const req=new Request('https://academic-compass.org/opportunities/example');assert.equal((await opportunityRoute(req,async()=>Response.json([]))).status,404);assert.equal((await opportunityRoute(req,async()=>new Response('',{status:500}))).status,503)});test('sitemap contains public detail',async()=>{const r=await opportunityRoute(new Request('https://academic-compass.org/sitemap.xml'),mock);assert.ok((await r.text()).includes('/opportunities/example'))});
test('English and Finnish details use direct links and self-canonical URLs',async()=>{
 for(const suffix of ['', '?lang=fi']){
  const url='https://academic-compass.org/opportunities/example'+suffix;
  const html=await (await opportunityRoute(new Request(url),mock)).text();
  assert.ok(html.includes('rel="canonical" href="'+url+'"'));
  assert.ok(html.includes('href="/privacy"'));
  assert.ok(html.includes('href="/contact"'));
  assert.doesNotMatch(html,/href="\/(contact|privacy)\.html/);
 }
});
