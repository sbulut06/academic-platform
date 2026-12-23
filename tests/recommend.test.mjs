import test from 'node:test';import assert from 'node:assert/strict';import {recommendations} from '../src/recommend.mjs';
test('profile matches active opportunities without claiming eligibility',()=>{
 const items=[{id:'expired',title:'Sociology PhD',country:'Finland',deadline:'2026-01-01'},{id:'exact',title:'Sociology PhD',country:'Finland',deadline:'2027-02-01'},{id:'topic',title:'Sociology fellowship',country:'Sweden',deadline:'2027-01-01'},{id:'other',title:'Chemistry',country:'France'},{id:'ended',title:'Sociology',country:'Finland',ends_on:'2026-01-01'}];
 assert.deepEqual(recommendations(items,{field:'Sociology',preferred_country:'Finland',career_stage:'doctoral'},new Date('2026-12-23')).map(r=>r.item.id),['exact','topic']);
});

test('whole-word topics avoid false substring matches',()=>{assert.deepEqual(recommendations([{id:'false',title:'Biological biology'},{id:'valid',title:'Law fellowship'},{id:'also-false',title:'Claw research'}],{field:'law'}).map(x=>x.item.id),['valid']);});
