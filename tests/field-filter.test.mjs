import test from 'node:test';import assert from 'node:assert/strict';import {fieldIds,matchesFields,matchesQuery} from '../public/field-filter.mjs';
const a={title:'Quantum physics',tags:['ford:1','ford:2']},b={title:'Winter School',tags:['ford:all']},c={title:'Other',tags:[]};
test('multiple fields and OR',()=>{assert.deepEqual(fieldIds(a),['1','2']);assert(matchesFields(a,new Set(['5','2'])));assert(!matchesFields(a,new Set(['3','5'])))});
test('all fields included, unknown excluded',()=>{assert(matchesFields(b,new Set(['4'])));assert(matchesFields(b,new Set(['all'])));assert(!matchesFields(c,new Set(['4'])));assert(matchesFields(c,new Set(['unknown'])));assert(!matchesFields(b,new Set(['unknown'])))});
test('keyword search bilingual and multi-token',()=>{assert(matchesQuery(a,'Quantum tekniikka'));assert(matchesQuery(a,'luonnontieteet'));assert(!matchesQuery(a,'quantum sociology'));assert(matchesQuery(a,''));assert(matchesQuery({title:'Lääke'},'laake'))});
test('no fields selected',()=>{for(const o of [a,b,c])assert(matchesFields(o,new Set()))});
