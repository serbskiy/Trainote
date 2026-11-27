import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createDeleteAccountHandler} from '../server/functions/delete-account/handler.mjs';
const now=Date.parse('2026-11-27T09:00:00Z'),seconds=Math.floor(now/1000);
const own='10000000-0000-4000-8000-000000000001',other='10000000-0000-4000-8000-000000000002';
const trusted={id:own,sub:own,role:'authenticated',amr:[{method:'password',timestamp:seconds-10}]};
function request({method='POST',auth='Bearer fixture',body={confirm:'delete-my-account'},origin}={}){
 return new Request('https://example.test/delete-account',{method,headers:{authorization:auth,'content-type':'application/json',...(origin?{origin}:{})},...(method==='POST'?{body:JSON.stringify(body)}:{})});
}
test('deletion targets only the authenticated caller after explicit confirmation and recent password authentication',async()=>{
 const removed=[];
 const handle=createDeleteAccountHandler({verify:async()=>trusted,remove:async id=>removed.push(id),now:()=>now});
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
  const handle=createDeleteAccountHandler({verify:async()=>identity,remove:async()=>{removed=true;},now:()=>now});
  const response=await handle(request());
  assert.ok([401,403].includes(response.status));assert.equal(removed,false);
 }
});
test('deletion errors are not reported as success and web origin is explicitly allowed',async()=>{
 let calls=0;
 const handle=createDeleteAccountHandler({verify:async()=>trusted,remove:async()=>{calls++;throw Error('internal');},now:()=>now,webOrigin:'https://trainer.example.test'});
 assert.equal((await handle(request({origin:'https://other.example.test'}))).status,403);
 assert.equal(calls,0);
 const preflight=await handle(request({method:'OPTIONS',origin:'https://trainer.example.test'}));
 assert.equal(preflight.status,204);assert.equal(preflight.headers.get('access-control-allow-origin'),'https://trainer.example.test');
 const response=await handle(request({origin:'https://trainer.example.test'}));
 assert.equal(response.status,503);assert.deepEqual(await response.json(),{code:'deletion_not_confirmed'});assert.equal(calls,1);
});
