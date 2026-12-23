import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sendWeeklyReport} from '../src/weekly-report.mjs';
function fixtures(){const emails=[],urls=[];const env={CONTACT_READY:'true',CONTACT_EMAIL:'owner@example.invalid',EMAIL:{send:async x=>emails.push(x)}};const request=async url=>{urls.push(new URL(url));return new Response('[]',{headers:{'content-range':'0-0/54'}})};return {env,emails,urls,request};}
test('weekly report sends once at 08:15 Helsinki in both winter and summer',async()=>{for(const [right,wrong] of [['2026-12-28T06:15:00Z','2026-12-28T05:15:00Z'],['2027-07-05T05:15:00Z','2027-07-05T06:15:00Z']]){const {env,emails,urls,request}=fixtures();await sendWeeklyReport({scheduledTime:Date.parse(wrong)},env,request);assert.equal(emails.length,0);await sendWeeklyReport({scheduledTime:Date.parse(right)},env,request);assert.equal(emails.length,1);assert.equal(emails[0].to,env.CONTACT_EMAIL);assert.match(emails[0].text,/deadlines: 54/);assert.equal(urls.length,3);assert.ok(urls.every(u=>u.searchParams.get('review_status')==='eq.published'));assert.ok(urls.every(u=>u.searchParams.get('select')==='id'));}});
test('report fails closed if verified mail binding or exact public count absent',async()=>{const {env,emails}=fixtures();const event={scheduledTime:Date.parse('2026-12-28T06:15:00Z')};await assert.rejects(sendWeeklyReport(event,{...env,CONTACT_READY:'false'}));await assert.rejects(sendWeeklyReport(event,env,async()=>new Response('[]')));assert.equal(emails.length,0);});

test('Cloudflare uses the explicit Monday abbreviation',()=>{const config=JSON.parse(readFileSync(new URL('../wrangler.jsonc',import.meta.url),'utf8'));assert.deepEqual(config.triggers.crons,['15 5,6 * * MON']);});
