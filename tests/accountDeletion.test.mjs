import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createDeleteAccountHandler,receiptDigest} from '../server/functions/delete-account/handler.mjs';
const now=Date.parse('2026-11-27T09:00:00Z'),seconds=Math.floor(now/1000);
const own='10000000-0000-4000-8000-000000000001',other='10000000-0000-4000-8000-000000000002';
const receipt='a'.repeat(64);
const trusted={id:own,sub:own,role:'authenticated',amr:[{method:'password',timestamp:seconds-10}]};
function request({method='POST',auth='Bearer fixture',body={confirm:'delete-my-account',receipt},origin}={}){
 return new Request('https://example.test/delete-account',{method,headers:{authorization:auth,'content-type':'application/json',...(origin?{origin}:{})},...(method==='POST'?{body:JSON.stringify(body)}:{})});
}
test('deletion targets only the authenticated caller after explicit confirmation and recent password authentication',async()=>{
 const removed=[];
 const handle=createDeleteAccountHandler({prepare:async()=>true,status:async()=> 'deleted',verify:async()=>trusted,remove:async id=>removed.push(id),now:()=>now});
 assert.equal((await handle(request({body:{confirm:'delete-my-account',id:other}}))).status,400);
 assert.equal((await handle(request({method:'GET'}))).status,405);
 assert.equal((await handle(request({auth:''}))).status,401);
 assert.equal((await handle(request({body:{confirm:'x'.repeat(300)}}))).status,400);
 assert.deepEqual(removed,[]);
 const response=await handle(request());
 assert.equal(response.status,200);assert.deepEqual(await response.json(),{code:'account_deleted'});
 assert.deepEqual(removed,[own]);
});
test('deletion refuses missing, mismatched, stale, recovery-only or future identity',async()=>{
 for(const identity of [null,{...trusted,sub:other},{...trusted,role:'anon'},{...trusted,amr:[]},{...trusted,amr:[{method:'otp',timestamp:seconds}]},{...trusted,amr:[{method:'password',timestamp:seconds-301}]},{...trusted,amr:[{method:'password',timestamp:seconds+1}]}]){
  let removed=false;
  const handle=createDeleteAccountHandler({prepare:async()=>true,status:async()=> 'deleted',verify:async()=>identity,remove:async()=>{removed=true;},now:()=>now});
  const response=await handle(request());
  assert.ok([401,403].includes(response.status));assert.equal(removed,false);
 }
});
test('deletion errors are not reported as success and web origin is explicitly allowed',async()=>{
 let calls=0;
 const handle=createDeleteAccountHandler({prepare:async()=>true,status:async()=> 'deleted',verify:async()=>trusted,remove:async()=>{calls++;throw Error('internal');},now:()=>now,webOrigin:'https://trainer.example.test'});
 assert.equal((await handle(request({origin:'https://other.example.test'}))).status,403);
 assert.equal(calls,0);
 const preflight=await handle(request({method:'OPTIONS',origin:'https://trainer.example.test'}));
 assert.equal(preflight.status,204);assert.equal(preflight.headers.get('access-control-allow-origin'),'https://trainer.example.test');
 const response=await handle(request({origin:'https://trainer.example.test'}));
 assert.equal(response.status,503);assert.deepEqual(await response.json(),{code:'deletion_not_confirmed'});assert.equal(calls,1);
});

test('receipt is hashed, prepared before delete and checked before success',async()=>{
 const calls=[],digest=await receiptDigest(receipt);
 assert.notEqual(digest,receipt);
 const handle=createDeleteAccountHandler({verify:async()=>trusted,prepare:async(id,hash)=>{calls.push(['prepare',id,hash]);return true;},remove:async id=>{calls.push(['remove',id]);},status:async hash=>{calls.push(['status',hash]);return 'pending';},now:()=>now});
 assert.equal((await handle(request())).status,503);
 assert.deepEqual(calls,[['prepare',own,digest],['remove',own],['status',digest]]);
});
test('receipt conflict does not remove the caller',async()=>{
 let removed=false;
 const handle=createDeleteAccountHandler({verify:async()=>trusted,prepare:async()=>false,remove:async()=>{removed=true;},status:async()=> 'unknown',now:()=>now});
 assert.equal((await handle(request())).status,409);assert.equal(removed,false);
});
test('status after lost response is capability scoped and reveals no owner',async()=>{
 const digest=await receiptDigest(receipt);
 const handle=createDeleteAccountHandler({verify:async()=>{throw Error('status must not require old session');},prepare:async()=>false,remove:async()=>{throw Error('status must not remove');},status:async hash=>hash===digest?'deleted':'unknown',now:()=>now});
 const query=secret=>request({auth:'',body:{action:'status',receipt:secret}});
 const confirmed=await handle(query(receipt));assert.equal(confirmed.status,200);assert.deepEqual(await confirmed.json(),{code:'account_deleted'});
 assert.deepEqual(await (await handle(query('b'.repeat(64)))).json(),{code:'unknown'});
 assert.equal((await handle(query('invalid'))).status,400);
 assert.equal((await handle(request({auth:'',body:{action:'status',receipt,id:own}}))).status,400);
});
