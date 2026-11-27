import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createWorkspaceLock,workspaceFileName} from '../src/db/workspace.ts';
const a='11111111-1111-4111-8111-111111111111',b='22222222-2222-4222-8222-222222222222';
test('cold maintenance reserves only one workspace before any normal connection can open',()=>{
 const lock=createWorkspaceLock(),lease=lock.reserveColdMaintenance(a);
 assert.equal(lock.assertColdMaintenance(lease),workspaceFileName(a));
 assert.equal(lock.current(),null);
 assert.throws(()=>lock.required(),/maintenance/);
 for(const owner of [a,b,null])assert.throws(()=>lock.select(owner),/Restart/);
 assert.throws(()=>lock.reserveColdMaintenance(b),/Cold restart/);
 assert.throws(()=>lock.reserveColdCleanup(a),/Maintenance/);
});
test('normal workspace and account cleanup prevent cold maintenance',()=>{
 const active=createWorkspaceLock();active.select(a);
 assert.throws(()=>active.reserveColdMaintenance(a),/Cold restart/);
 const cleanup=createWorkspaceLock();cleanup.reserveColdCleanup(a);
 assert.throws(()=>cleanup.reserveColdMaintenance(a),/Cold restart/);
});
test('maintenance lease cannot be forged or reused after revocation',()=>{
 const lock=createWorkspaceLock(),lease=lock.reserveColdMaintenance(a);
 assert.throws(()=>lock.assertColdMaintenance({...lease}),/invalid/);
 assert.equal(Object.isFrozen(lease),true);
 lease.revoke();lease.revoke();
 assert.throws(()=>lock.assertColdMaintenance(lease),/revoked/);
 assert.throws(()=>lock.select(a),/Restart/);
 assert.throws(()=>lock.reserveColdMaintenance(a),/Cold restart/);
 const other=createWorkspaceLock();
 assert.throws(()=>other.assertColdMaintenance(lease),/invalid/);
});
test('standalone maintenance remains separate from account scope',()=>{
 const lock=createWorkspaceLock(),lease=lock.reserveColdMaintenance(null);
 assert.equal(lock.assertColdMaintenance(lease),workspaceFileName(null));
 assert.throws(()=>lock.select(a),/Restart/);
 const fresh=createWorkspaceLock();assert.equal(fresh.select(a),workspaceFileName(a));
});
