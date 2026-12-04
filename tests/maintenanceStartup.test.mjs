import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createWorkspaceLock,workspaceFileName} from '../src/db/workspace.ts';
import {createMaintenanceStartup,parseMaintenanceIntent} from '../src/auth/maintenanceStartup.ts';
const a='11111111-1111-4111-8111-111111111111',b='22222222-2222-4222-8222-222222222222',issuer='https://example.test';
const intent={version:1,owner:a,issuer};
const auth={kind:'account',owner:a,issuer};
function store(initial=null){
 let raw=initial;
 return {read:async()=>raw,write:async v=>{raw=v;},clear:async()=>{raw=null;}};
}
test('maintenance marker contains only scope and rejects secrets, paths and invalid issuer',()=>{
 assert.deepEqual(parseMaintenanceIntent(JSON.stringify(intent)),intent);
 assert.deepEqual(parseMaintenanceIntent(JSON.stringify({version:1,owner:null,issuer:null})),{version:1,owner:null,issuer:null});
 for(const invalid of [{...intent,key:'secret'},{...intent,owner:'../db'},{...intent,issuer:'https://example.test/path'},{...intent,issuer:null},{version:2,owner:a,issuer}]){
  assert.throws(()=>parseMaintenanceIntent(JSON.stringify(invalid)));
 }
});
test('request persists intent for authenticated current workspace and cold startup reserves it',async()=>{
 const storage=store(),live=createWorkspaceLock();live.select(a);
 await createMaintenanceStartup(live,storage,async()=>auth,async()=>false).request(intent);
 const cold=createWorkspaceLock(),controller=createMaintenanceStartup(cold,storage,async()=>auth,async()=>false);
 const state=await controller.startup();assert.equal(state.kind,'maintenance');
 assert.equal(controller.assertActive(state.lease),workspaceFileName(a));
 await controller.reverify(state.lease);
 await controller.finish(state.lease);assert.equal(await storage.read(),null);
 assert.throws(()=>cold.select(a),/Restart/);
 assert.throws(()=>controller.assertActive(state.lease),/revoked/);
});
test('startup fails closed for different account, issuer, missing session, recovery or deletion',async()=>{
 for(const [identity,blocked] of [[{...auth,owner:b},false],[{...auth,issuer:'https://other.test'},false],[{kind:'unavailable'},false],[{kind:'standalone'},false],[auth,true]]){
  const storage=store(JSON.stringify(intent)),lock=createWorkspaceLock();
  const ctl=createMaintenanceStartup(lock,storage,async()=>identity,async()=>blocked);
  await assert.rejects(()=>ctl.startup());assert.equal(lock.current(),null);
  assert.equal(await storage.read(),JSON.stringify(intent));
 }
});
test('auth revocation during asynchronous verification never reserves workspace',async()=>{
 const lock=createWorkspaceLock(),storage=store(JSON.stringify(intent));
 let resolve;const verified=new Promise(r=>{resolve=r;});
 const ctl=createMaintenanceStartup(lock,storage,()=>verified,async()=>false);
 const running=ctl.startup();ctl.revoke();resolve(auth);
 await assert.rejects(()=>running);assert.equal(lock.current(),null);assert.equal(await storage.read(),JSON.stringify(intent));
});
test('reverification failure revokes active lease and keeps marker until explicit finish',async()=>{
 const storage=store(JSON.stringify(intent)),lock=createWorkspaceLock();
 let identity=auth;const ctl=createMaintenanceStartup(lock,storage,async()=>identity,async()=>false);
 const state=await ctl.startup();identity={...auth,owner:b};
 await assert.rejects(()=>ctl.reverify(state.lease));
 assert.throws(()=>ctl.assertActive(state.lease),/revoked/);
 assert.equal(await storage.read(),JSON.stringify(intent));
 await ctl.finish(state.lease);assert.equal(await storage.read(),null);
 assert.throws(()=>lock.select(a),/Restart/);
});
test('missing marker permits normal startup; unreadable marker does not',async()=>{
 const ctl=createMaintenanceStartup(createWorkspaceLock(),store(),async()=>{throw Error('unexpected verify');},async()=>false);
 assert.deepEqual(await ctl.startup(),{kind:'normal'});
 const bad=createMaintenanceStartup(createWorkspaceLock(),{...store(),read:async()=>{throw Error('locked');}},async()=>auth,async()=>false);
 await assert.rejects(()=>bad.startup(),/locked/);
});
