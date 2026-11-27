import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseTrainingNote,validateNotePreview} from '../src/utils/trainingNotes.ts';
import {createSerialQueue} from '../src/utils/serialQueue.ts';
const session={date:'2026-11-27',title:'Test',exercises:[{raw:'жим 60 × 3 × 10',name:'жим',load:60,sets:3,reps:10,ambiguous:false,unit:'kg'}]};
test('journal validation rejects malformed numeric records before persistence',()=>{
 const e=session.exercises[0];
 for(const patch of [{load:-1},{load:Infinity},{sets:0},{reps:1.5},{unit:'invalid'},{unit:'bodyweight'},{catalogId:' '},{ambiguous:true},{setDetails:[]},{load:null,reps:null,sets:2,setDetails:[{load:60,reps:10}]}]){
  assert.ok(validateNotePreview([{...session,exercises:[{...e,...patch}]}]).length,JSON.stringify(patch));
 }
 assert.deepEqual(validateNotePreview([session]),[]);
});
test('journal validation accepts legitimate ambiguous notes, individual sets and bodyweight',()=>{
 const imported=parseTrainingNote('Тренировка 27.11.26:\nОтжимания до отказа\nЖим 60 кг × 3 × 10');
 assert.deepEqual(validateNotePreview(imported.sessions),[]);
 const e={...session.exercises[0],load:null,reps:null,sets:2,setDetails:[{load:60,reps:10},{load:70,reps:8}]};
 assert.deepEqual(validateNotePreview([{...session,exercises:[e]}]),[]);
 assert.deepEqual(validateNotePreview([{...session,exercises:[{...session.exercises[0],unit:'bodyweight',load:0}]}]),[]);
});
test('directory queue serializes refresh and mutations without poisoning after rejection',async()=>{
 const enqueue=createSerialQueue(),calls=[];
 let release;const waiting=new Promise(r=>{release=r;});
 const read=enqueue(async()=>{calls.push('read');await waiting;calls.push('read complete');});
 const write=enqueue(async()=>{calls.push('write');throw Error('failed');});
 const next=enqueue(async()=>{calls.push('next');return 7;});
 await Promise.resolve();assert.deepEqual(calls,['read']);release();
 await read;await assert.rejects(write,/failed/);assert.equal(await next,7);
 assert.deepEqual(calls,['read','read complete','write','next']);
});
