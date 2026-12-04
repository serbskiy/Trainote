import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createDraftWriteGate} from '../src/db/draftWriteGate.ts';
import {checkImportBytes,decodeImportFile} from '../src/utils/importFileRules.ts';
test('replacement drains queued draft writes and rejects stale writes and commits',async()=>{
 const gate=createDraftWriteGate(),generation=gate.generation(),calls=[];
 let release;const waiting=new Promise(r=>{release=r;});
 const prior=gate.run(async()=>{await waiting;calls.push('draft');},generation);
 const replace=gate.replace(async()=>{calls.push('restore');});
 const stale=gate.run(async()=>{calls.push('stale');},generation);
 release();await prior;await replace;await assert.rejects(stale,/восстановлены/);
 await gate.run(async()=>{calls.push('new');},gate.generation());
 assert.deepEqual(calls,['draft','restore','new']);
});
test('rolled back replacement leaves editor generation valid',async()=>{
 const gate=createDraftWriteGate(),generation=gate.generation();
 await assert.rejects(()=>gate.replace(async()=>{throw Error('rollback');}),/rollback/);
 assert.equal(gate.generation(),generation);
 assert.equal(await gate.run(async()=>42,generation),42);
});
test('file import verifies actual byte length and rejects invalid UTF-8',()=>{
 const bytes=new TextEncoder().encode('Жим 60*3*10');
 assert.equal(decodeImportFile('note.txt',bytes.length,bytes,'note'),'Жим 60*3*10');
 assert.throws(()=>decodeImportFile('note.txt',bytes.length+1,bytes,'note'),/изменился/);
 assert.throws(()=>decodeImportFile('note.txt',2,new Uint8Array([0xc3,0x28]),'note'),/UTF-8/);
 assert.throws(()=>checkImportBytes('test.xlsx',5,new Uint8Array(6),'workbook'),/изменился/);
 assert.throws(()=>checkImportBytes('test.xlsx',5.5,new Uint8Array(5),'workbook'));
});
