import test from 'node:test';
import assert from 'node:assert/strict';
import {readSaved,writeSaved} from '../public/local-saved.mjs';
import worker from '../worker.mjs';
test('legacy local bookmarks and all application statuses survive round trip',()=>{
 let raw='{"a":"saved","b":"applied","c":"accepted","d":"declined","bad":"unexpected"}';
 const storage={getItem:k=>{assert.equal(k,'ac2-saved');return raw},setItem:(k,v)=>{assert.equal(k,'ac2-saved');raw=v}};
 const records=readSaved(storage);assert.deepEqual({...records},{a:'saved',b:'applied',c:'accepted',d:'declined'});
 records.a='accepted';delete records.b;writeSaved(records,storage);assert.deepEqual({...readSaved(storage)},{a:'accepted',c:'accepted',d:'declined'});
 raw='invalid';assert.deepEqual({...readSaved(storage)},{});
 assert.throws(()=>writeSaved({}, {setItem(){throw Error('storage blocked')}}));
});
test('retired routes fail closed even with old auth flags enabled',async()=>{
 const env={ASSETS:{fetch:()=>{throw Error('retired assets must not be served')}},ACCOUNT_TEST_READY:'true',AUTH_CAPTCHA_READY:'true',PUBLIC_SIGNUP_READY:'true'};
 for(const path of ['/account','/account.html','/account/','/account.js','/account/recovery','/session.js','/api/auth-config','/api/auth/callback']){
  for(const method of ['GET','POST']){const r=await worker.fetch(new Request('https://academic-compass.org'+path,{method}),env);assert.equal(r.status,404);assert.equal(r.headers.get('cache-control'),'no-store');assert.equal(r.headers.get('referrer-policy'),'no-referrer')}
 }
});
