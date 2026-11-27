import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createColdDeletion} from '../src/auth/coldDeletion.ts';
import {createWorkspaceLock,workspaceFileName} from '../src/db/workspace.ts';
import {eraseAccountDatabase} from '../src/auth/accountDatabaseFiles.ts';
const a='11111111-1111-4111-8111-111111111111',b='22222222-2222-4222-8222-222222222222',issuer='https://example.test',receipt='a'.repeat(64);
function fixture(){
 const state={raw:null,owner:a,status:'unknown',response:'deleted',calls:[],blocked:false,files:new Set([workspaceFileName(a),workspaceFileName(b),'trainote.db','export.json'])};
 const deps={issuer,lock:createWorkspaceLock(),storage:{read:async()=>state.raw,write:async raw=>{state.raw=raw;state.calls.push('write:'+JSON.parse(raw).phase);},clear:async()=>{state.raw=null;}},receipt:async()=>receipt,currentOwner:async()=>state.owner,verifiedOwner:async()=>a,blockers:async()=>state.blocked,reauth:async owner=>({owner,token:'verified'}),request:async(secret,token)=>{assert.equal(secret,receipt);assert.equal(token,'verified');assert.equal(JSON.parse(state.raw).phase,'pending');state.calls.push('request');return state.response;},status:async secret=>{assert.equal(secret,receipt);return state.status;},quiesce:async()=>{},erase:async file=>{assert.equal(JSON.parse(state.raw).phase,'confirmed');state.files.delete(file);state.calls.push('erase');},finishSession:async()=>{state.owner=null;}};
 const live=createWorkspaceLock();live.select(a);
 const queue=()=>createColdDeletion({...deps,lock:live}).queue();
 return {state,deps,queue,cold:()=>createColdDeletion(deps)};
}
test('live request only queues; cold password confirmation dispatches and erases only owner scope',async()=>{
 const {state,queue,cold}=fixture();await queue();
 assert.deepEqual(state.calls,['write:queued']);
 assert.equal(await cold().advance(),'queued');
 assert.equal(await cold().advance('password'),'complete');
 assert.deepEqual(state.calls,['write:queued','write:pending','request','write:confirmed','erase']);
 assert.deepEqual([...state.files],[workspaceFileName(b),'trainote.db','export.json']);assert.equal(state.raw,null);
});
test('queued cancellation does not touch files; pending cancellation refused',async()=>{
 const {state,queue,cold}=fixture();await queue();await cold().cancelQueued();assert.equal(state.raw,null);assert.equal(state.files.size,4);
 await queue();state.response='unknown';assert.equal(await cold().advance('password'),'pending');
 await assert.rejects(()=>cold().cancelQueued(),/cannot be cancelled/);assert.equal(state.files.size,4);
 state.owner=null;state.status='deleted';assert.equal(await cold().advance(),'complete');
});
test('request network failure preserves pending marker and retries same receipt',async()=>{
 const {state,deps,queue,cold}=fixture();await queue();const original=deps.request;
 deps.request=async()=>{throw Error('network');};await assert.rejects(()=>cold().advance('password'),/network/);
 assert.equal(JSON.parse(state.raw).receipt,receipt);assert.equal(state.files.size,4);
 deps.request=original;assert.equal(await cold().advance('password'),'complete');
});
test('wrong account, reauth mismatch and maintenance block preserve data',async()=>{
 const {state,deps,queue,cold}=fixture();await queue();state.owner=b;
 await assert.rejects(()=>cold().advance('password'),/changed/);state.owner=a;
 deps.reauth=async()=>({owner:b,token:'token'});await assert.rejects(()=>cold().advance('password'),/Wrong/);
 state.blocked=true;await assert.rejects(()=>cold().advance('password'),/blocked/);assert.equal(state.files.size,4);
 assert.deepEqual(state.calls,['write:queued']);
});
test('confirmed cleanup failure persists marker and retries without resending deletion',async()=>{
 const {state,deps,queue,cold}=fixture();await queue();const original=deps.erase;
 deps.erase=async()=>{throw Error('disk');};await assert.rejects(()=>cold().advance('password'),/disk/);
 assert.equal(JSON.parse(state.raw).phase,'confirmed');deps.erase=original;state.owner=null;
 assert.equal(await cold().advance(),'complete');assert.equal(state.calls.filter(x=>x==='request').length,1);
});
test('account file cleanup is exact, retryable and refuses legacy or arbitrary filenames',async()=>{
 const f=workspaceFileName(a),other=workspaceFileName(b),files=new Set([f,f+'-wal',f+'-shm',f+'-journal',other,'trainote.db','export.json']);
 const erase=()=>eraseAccountDatabase(f,name=>files.has(name),async name=>{files.delete(name);},name=>{files.delete(name);});
 await erase();await erase();assert.deepEqual([...files],[other,'trainote.db','export.json']);
 await assert.rejects(()=>eraseAccountDatabase('trainote.db',()=>true,async()=>{},()=>{}),/Invalid/);
});
