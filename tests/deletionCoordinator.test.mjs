import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createDeletionCoordinator,parseDeletionRecord} from '../src/auth/deletionCoordinator.ts';
import {workspaceFileName} from '../src/db/workspace.ts';
const a='10000000-0000-4000-8000-000000000001',b='10000000-0000-4000-8000-000000000002';
const receipt='a'.repeat(64),issuer='https://example.test';
function fixture(){
 const state={raw:null,owner:a,response:'deleted',resolved:'unknown',calls:[],files:new Set([workspaceFileName(a),workspaceFileName(b),'trainote.db','export.json'])};
 const deps={
  issuer,generateReceipt:async()=>receipt,
  read:async()=>state.raw,
  write:async raw=>{state.calls.push('write:'+JSON.parse(raw).phase);state.raw=raw;},
  clear:async()=>{state.calls.push('clear');state.raw=null;},
  currentOwner:async()=>state.owner,
  requestDeletion:async (id,secret)=>{assert.equal(secret,receipt);assert.equal(JSON.parse(state.raw).receipt,secret);state.calls.push('request:'+id);return state.response;},
  resolveDeletion:async secret=>{assert.equal(secret,receipt);state.calls.push('resolve');return state.resolved;},
  quiesce:async id=>{state.calls.push('quiesce:'+id);},
  eraseDatabase:async file=>{state.calls.push('erase:'+file);state.files.delete(file);},
  finishSession:async id=>{assert.ok(state.owner===null||state.owner===id);state.calls.push('finish:'+id);state.owner=null;},
 };
 return {state,deps,coordinator:createDeletionCoordinator(deps)};
}
test('deletion persists intent before request and erases only confirmed account database',async()=>{
 const {state,coordinator}=fixture();
 assert.equal(await coordinator.start(a),'complete');
 assert.deepEqual(state.calls,['write:pending','quiesce:'+a,'request:'+a,'write:confirmed','quiesce:'+a,'erase:'+workspaceFileName(a),'finish:'+a,'clear']);
 assert.deepEqual([...state.files],[workspaceFileName(b),'trainote.db','export.json']);
});
test('lost response does not erase data, restart needs authoritative confirmation',async()=>{
 const {state,deps,coordinator}=fixture();
 deps.requestDeletion=async()=>{throw Error('network');};
 await assert.rejects(coordinator.start(a),/network/);
 assert.equal((await coordinator.pending()).phase,'pending');
 const restarted=createDeletionCoordinator(deps);
 assert.equal(await restarted.resume(),'pending');
 assert.equal(state.files.size,4);
 state.owner=null;state.resolved='deleted';
 assert.equal(await restarted.resume(),'complete');
 assert.equal(state.files.size,3);
});
test('failure after confirmed deletion leaves retry marker and supports idempotent cleanup',async()=>{
 const {state,deps,coordinator}=fixture();
 const erase=deps.eraseDatabase;
 deps.eraseDatabase=async file=>{await erase(file);throw Error('interrupted');};
 await assert.rejects(coordinator.start(a),/interrupted/);
 assert.equal((await coordinator.pending()).phase,'confirmed');
 deps.eraseDatabase=erase;state.owner=null;
 assert.equal(await createDeletionCoordinator(deps).resume(),'complete');
 assert.equal(state.files.size,3);
});
test('account mismatch and invalid marker fail closed without erasing anything',async()=>{
 const {state,coordinator}=fixture();
 await assert.rejects(coordinator.start(b),/Account changed/);
 state.raw=JSON.stringify({version:2,owner:a,issuer,receipt,phase:'confirmed'});state.owner=b;
 await assert.rejects(coordinator.resume(),/Account changed/);
 assert.equal(state.files.size,4);
 for(const raw of ['bad','{}',JSON.stringify({version:2,owner:'../trainote.db',issuer,receipt,phase:'confirmed'})])assert.throws(()=>parseDeletionRecord(raw));
});
test('failed intent write never makes a server deletion request',async()=>{
 const {state,deps,coordinator}=fixture();
 deps.write=async()=>{throw Error('storage');};
 await assert.rejects(coordinator.start(a),/storage/);
 assert.deepEqual(state.calls,[]);assert.equal(state.files.size,4);
});
test('concurrent deletion is rejected and quiesce failure retains confirmed marker',async()=>{
 const {state,deps,coordinator}=fixture();
 let release;deps.requestDeletion=()=>new Promise(r=>{release=r;});
 const first=coordinator.start(a);
 await assert.rejects(coordinator.start(a),/already in progress/);
 while(!release)await new Promise(r=>setImmediate(r));
 deps.quiesce=async()=>{throw Error('open connection');};release('deleted');
 await assert.rejects(first,/open connection/);
 assert.equal((await coordinator.pending()).phase,'confirmed');
 assert.equal(state.files.size,4);
});

test('receipt remains stable across restart and is not sent to a different server',async()=>{
 const {state,deps,coordinator}=fixture();
 state.response='unknown';
 assert.equal(await coordinator.start(a),'pending');
 assert.equal((await coordinator.pending()).receipt,receipt);
 deps.issuer='https://other.test';
 await assert.rejects(createDeletionCoordinator(deps).resume(),/server changed/);
 assert.equal(state.files.size,4);
 assert.equal(state.calls.filter(c=>c==='resolve').length,0);
 deps.issuer=issuer;state.resolved='deleted';
 assert.equal(await createDeletionCoordinator(deps).resume(),'complete');
});
test('quiescing failure before server request preserves pending intent and data',async()=>{
 const {state,deps,coordinator}=fixture();
 deps.quiesce=async()=>{throw Error('busy database');};
 await assert.rejects(coordinator.start(a),/busy database/);
 assert.equal((await coordinator.pending()).phase,'pending');
 assert.equal(state.calls.filter(c=>c.startsWith('request:')).length,0);
 assert.equal(state.files.size,4);
});
