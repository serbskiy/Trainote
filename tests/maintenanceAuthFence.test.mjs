import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createMaintenanceAuthFence} from '../src/auth/maintenanceAuthFence.ts';
import {createMaintenanceStartup} from '../src/auth/maintenanceStartup.ts';
import {createWorkspaceLock} from '../src/db/workspace.ts';
const a='11111111-1111-4111-8111-111111111111',b='22222222-2222-4222-8222-222222222222',issuer='https://example.test';
test('same-account refresh does not revoke maintenance, logout or recovery does',()=>{
 for(const event of ['SIGNED_OUT','PASSWORD_RECOVERY']){
  let revoked=0;
  const fence=createMaintenanceAuthFence(a,()=>revoked++);
  fence.observe('INITIAL_SESSION',a);
  fence.observe('TOKEN_REFRESHED',a);fence.verify(a);fence.assert();
  fence.observe(event,a);
  assert.throws(()=>fence.assert(),/revoked/);
  fence.observe('SIGNED_IN',a);
  assert.throws(()=>fence.verify(a),/changed/);
  assert.equal(revoked,1);
 }
});
test('missing session or different account irrevocably invalidates fence',()=>{
 for(const owner of [null,b,'../db']){
  const fence=createMaintenanceAuthFence(a,()=>{});
  fence.observe('INITIAL_SESSION',owner);
  assert.throws(()=>fence.verify(a),/changed/);
 }
});
test('server proof mismatch cannot be overridden by cached auth event',()=>{
 const fence=createMaintenanceAuthFence(a,()=>{});
 fence.observe('SIGNED_IN',a);
 assert.throws(()=>fence.verify(b),/changed/);
 assert.throws(()=>fence.assert(),/revoked/);
});
test('auth revocation after cold reservation prevents further access',async()=>{
 const lock=createWorkspaceLock(),raw=JSON.stringify({version:1,owner:a,issuer});
 const storage={read:async()=>raw,write:async()=>{},clear:async()=>{}};
 const ctl=createMaintenanceStartup(lock,storage,async()=>({kind:'account',owner:a,issuer}),async()=>false);
 const fence=createMaintenanceAuthFence(a,ctl.revoke);
 const state=await ctl.startup();
 fence.observe('TOKEN_REFRESHED',a);ctl.assertActive(state.lease);
 fence.observe('SIGNED_IN',b);
 assert.throws(()=>ctl.assertActive(state.lease),/revoked/);
 assert.throws(()=>lock.select(b),/Restart/);
});
