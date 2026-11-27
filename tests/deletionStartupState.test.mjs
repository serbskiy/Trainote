import {test} from 'node:test';
import assert from 'node:assert/strict';
import {inspectDeletionStartup} from '../src/auth/deletionStartupState.ts';
const base={version:2,owner:'10000000-0000-4000-8000-000000000001',issuer:'https://example.test',receipt:'a'.repeat(64)};
test('native startup opens workspace only when durable record is absent',async()=>{
 assert.equal(await inspectDeletionStartup(async()=>null),'ready');
 for(const phase of ['pending','confirmed'])assert.equal(await inspectDeletionStartup(async()=>JSON.stringify({...base,phase})),'pending');
});
test('unreadable or corrupted deletion state blocks startup without leaking secret',async()=>{
 for(const raw of ['', 'invalid', '{}', JSON.stringify({...base,phase:'bad'})])assert.equal(await inspectDeletionStartup(async()=>raw),'blocked');
 assert.equal(await inspectDeletionStartup(async()=>{throw Error('storage unavailable');}),'blocked');
});
