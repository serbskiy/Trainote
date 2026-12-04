import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseTrainingNote,parseExercise,sessionFingerprint,validateNotePreview} from '../src/utils/trainingNotes.ts';
const sample='Клиент А:\nФулл-бади 21.11.26:\nМост пустой 4*12\nТяга 10*4*12\n\nФулл-бади 25.11.26:\nЖим 12,5х3х10\nТренажёр зелёный 12*2';
test('dated note groups, explicit number order and ambiguous rows',()=>{
 const r=parseTrainingNote(sample,true);
 assert.equal(r.errors.length,0);assert.equal(r.clientHint,'Клиент А');assert.equal(r.sessions.length,2);
 assert.equal(r.sessions[0].date,'2026-11-21');assert.equal(r.sessions[1].date,'2026-11-25');
 assert.equal(r.sessions[0].exercises[0].load,null);assert.equal(r.sessions[0].exercises[1].sets,4);
 assert.equal(r.sessions[1].exercises[0].load,12.5);assert.equal(r.sessions[1].exercises[1].raw,'Тренажёр зелёный 12*2');
 assert.equal(parseExercise('Жим 10*4*12',false).load,null);
 assert.equal(sessionFingerprint(r.sessions[0]),sessionFingerprint(parseTrainingNote(sample,false).sessions[0]));
});
test('invalid date, second client, undated text cannot be imported silently',()=>{
 assert.ok(parseTrainingNote('Тренировка 30.02.26:\nЖим 10*3*10').errors.length);
 assert.ok(parseTrainingNote(sample+'\nДругой клиент:\nТренировка 25.11.26:\nЖим 2*3*4').errors.length);
 assert.ok(parseTrainingNote('Жим 10*3*10').errors.length);
});

test('common triples recognized by default',()=>{const r=parseTrainingNote(sample);assert.equal(r.sessions[0].exercises[1].load,10);assert.equal(r.sessions[0].exercises[1].sets,4);assert.equal(r.sessions[0].exercises[1].reps,12);assert.equal(r.sessions[1].exercises[1].ambiguous,true);});

test('edited preview validates date, name and exercise content before import',()=>{
 const parsed=parseTrainingNote(sample);
 assert.deepEqual(validateNotePreview(parsed.sessions),[]);
 const a=structuredClone(parsed.sessions);a[0].date='2026-02-30';assert.ok(validateNotePreview(a).length);
 a[0].date='2026-11-25';a[0].exercises[0]=parseExercise('',true);assert.ok(validateNotePreview(a).length);
 a[0].exercises[0]=parseExercise('Жим 60*3*10',true);assert.deepEqual(validateNotePreview(a),[]);
 assert.equal(a[0].exercises[0].load,60);
 assert.notEqual(a[0].exercises[0].raw,parsed.sessions[0].exercises[0].raw);
 assert.ok(validateNotePreview([]).length);
});

test('explicit kilograms and pounds are recognized without inferring unknown units',()=>{
 assert.equal(parseExercise('Жим 60 кг*3*10',true).unit,'kg');
 assert.equal(parseExercise('Жим 135 lb*3*10',true).unit,'lb');
 assert.equal(parseExercise('Жим 60*3*10',true).unit,undefined);
});
