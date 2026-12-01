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

test('pre-aborted request never invokes fetch',async()=>{
 const original=globalThis.fetch;let calls=0;const controller=new AbortController();controller.abort();
 globalThis.fetch=async()=>{calls++;return new Response('unexpected');};
 try{await assert.rejects(boundedFetch('http://localhost',{signal:controller.signal}),/aborted/);assert.equal(calls,0);}finally{globalThis.fetch=original;}
});
test('caller cancellation settles even if the underlying fetch ignores abort',async()=>{
 const original=globalThis.fetch;const controller=new AbortController();let signal;
 globalThis.fetch=(_url,init)=>{signal=init.signal;return new Promise(()=>{});};
 try{const pending=boundedFetch('http://localhost',{signal:controller.signal},1000);await Promise.resolve();controller.abort();await assert.rejects(pending,/aborted/);assert.equal(signal.aborted,true);}finally{globalThis.fetch=original;}
});
