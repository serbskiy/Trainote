import {test} from 'node:test';
import assert from 'node:assert/strict';
import {boundedFetch} from '../src/auth/network.ts';
test('network deadline rejects a stalled fetch and aborts it',async()=>{
 const original=globalThis.fetch;let signal;
 globalThis.fetch=(_url,init)=>{signal=init.signal;return new Promise(()=>{});};
 try{await assert.rejects(boundedFetch('http://localhost',{},20),/timeout/);assert.equal(signal.aborted,true);}finally{globalThis.fetch=original;}
});
test('network wrapper preserves response',async()=>{
 const original=globalThis.fetch;globalThis.fetch=async()=>new Response('ok');
 try{assert.equal(await (await boundedFetch('http://localhost',{},100)).text(),'ok');}finally{globalThis.fetch=original;}
});
