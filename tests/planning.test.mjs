import test from 'node:test';import assert from 'node:assert/strict';import {calendar} from '../src/planning.mjs';
test('calendar excludes expired and invalid dates, escapes injected lines',()=>{const out=calendar([{id:'a',title:'Title\nEND:VEVENT',deadline:'2027-01-03'},{id:'b',title:'Past',deadline:'2026-01-01'},{id:'c',title:'Invalid',deadline:'2027-02-31'}],new Date('2026-12-23T12:00:00Z'));assert.match(out,/DTSTART;VALUE=DATE:20270103/);assert.match(out,/SUMMARY:Title\\nEND:VEVENT/);assert(!out.includes('Past'));assert(!out.includes('Invalid'));});

test('calendar excludes closed application windows',()=>{assert(!calendar([{id:'closed',title:'Closed',deadline:'2027-01-03',ends_on:'2026-12-01'}],new Date('2026-12-23')).includes('SUMMARY:Closed'));});
