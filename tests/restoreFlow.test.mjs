import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRestoreFlow} from '../src/db/restoreFlow.ts';
const summary={frames:2,bytes:100,counts:[1]};
test('restore requires preview and explicit confirmation; session is single-use',async()=>{
 let writes=0,verified=0,exits=0;
 const flow=createRestoreFlow(async()=>({preview:async()=>summary,restore:async()=>{writes++;}}),async()=>{verified++;},async()=>{exits++;});
 await assert.rejects(()=>flow.restore('replace',true),/Confirm/);
 const preview=await flow.preview('file','key');preview.counts[0]=99;assert.equal(summary.counts[0],1);
 await assert.rejects(()=>flow.restore('replace',false),/Confirm/);
 await flow.restore('replace',true);assert.equal(writes,1);assert.equal(flow.committed,true);assert.equal(verified,2);
 await assert.rejects(()=>flow.preview('file','key'),/committed/);
 await flow.exit();assert.equal(exits,1);await assert.rejects(()=>flow.exit(),/unavailable/);
});
test('cancel during preview invalidates session and exit waits for active operation',async()=>{
 let release;const pending=new Promise(r=>{release=r;});
 const flow=createRestoreFlow(async()=>({preview:()=>pending,restore:async()=>{throw Error('unexpected write');}}),async()=>{},async()=>{});
 const preview=flow.preview('file','key');flow.cancel();
 await assert.rejects(()=>flow.exit(),/unavailable/);
 release(summary);await assert.rejects(()=>preview,/cancelled/);
 await assert.rejects(()=>flow.restore('empty',true),/Confirm/);await flow.exit();
});
test('identity verification failure prevents restore and consumes preview',async()=>{
 let fail=false,writes=0;
 const flow=createRestoreFlow(async()=>({preview:async()=>summary,restore:async()=>{writes++;}}),async()=>{if(fail)throw Error('auth');},async()=>{});
 await flow.preview('file','key');fail=true;await assert.rejects(()=>flow.restore('replace',true),/auth/);
 fail=false;await assert.rejects(()=>flow.restore('replace',true),/Confirm/);assert.equal(writes,0);
});
test('cancel after transaction commits cannot turn success into rollback',async()=>{
 let flow;flow=createRestoreFlow(async()=>({preview:async()=>summary,restore:async()=>{flow.cancel();}}),async()=>{},async()=>{});
 await flow.preview('file','key');await flow.restore('empty',true);assert.equal(flow.committed,true);
});
