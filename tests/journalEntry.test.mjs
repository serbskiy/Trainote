import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeSession,exerciseSeries,exerciseInput,expandSets,copySessionDraft,exerciseVolumeSeries} from '../src/utils/journalEntry.ts';
import {sessionFingerprint} from '../src/utils/trainingNotes.ts';
const row={name:'Жим',load:'12,5',sets:'4',reps:'12',raw:''};
test('manual journal validates values and preserves ambiguous original',()=>{
 const s=makeSession('2026-11-25','Тренировка',[row,{name:'Тяга',load:'',sets:'',reps:'',raw:'зелёный бодибар'}]);
 assert.equal(s.exercises[0].load,12.5);assert.equal(s.exercises[1].raw,'зелёный бодибар');assert.equal(s.exercises[1].ambiguous,true);
 assert.throws(()=>makeSession('2026-02-30','Тест',[row]));
 assert.throws(()=>makeSession('2026-11-25','Тест',[{...row,sets:'0'}]));
});
test('progress only uses confirmed numeric data and groups by day',()=>{
 const a=makeSession('2026-11-25','Тест',[row,{...row,load:'15'}]);
 const b=makeSession('2026-11-26','Тест',[{...row,load:'20'}]);
 const c=makeSession('2026-11-27','Тест',[{...row,load:'',sets:'',reps:'',raw:'без веса'}]);
 assert.deepEqual(exerciseSeries([c,b,a],'жим').map(x=>x.load),[15,20]);
});

test('individual sets preserve order, validate fields and calculate real best set',()=>{
 const input={...row,raw:'Рабочие подходы',setDetails:[{load:'60',reps:'12'},{load:'80',reps:'8'},{load:'80',reps:'6'},{load:'80',reps:'8'}]};
 const s=makeSession('2026-11-25','Тренировка',[input]);
 assert.deepEqual(s.exercises[0].setDetails,[{load:60,reps:12},{load:80,reps:8},{load:80,reps:6},{load:80,reps:8}]);
 assert.equal(s.exercises[0].sets,4);
 assert.equal(s.exercises[0].load,null);
 assert.deepEqual(exerciseInput(s.exercises[0]).setDetails,input.setDetails);
 assert.deepEqual(exerciseSeries([s],'жим'),[{date:'2026-11-25',load:80,sets:2,reps:8}]);
 assert.notEqual(sessionFingerprint(s),sessionFingerprint(makeSession('2026-11-25','Тренировка',[{...input,setDetails:[{load:'81',reps:'8'}]}])));
 for(const bad of [{load:'',reps:'8'},{load:'-1',reps:'8'},{load:'10',reps:'0'},{load:'10',reps:'1,5'}])assert.throws(()=>makeSession('2026-11-25','Тренировка',[{...input,setDetails:[bad]}]));
 assert.deepEqual(expandSets({...row,sets:'2'}),[{load:'12,5',reps:'12'},{load:'12,5',reps:'12'}]);
 assert.throws(()=>expandSets({...row,sets:'101'}));
});

test('copy workout creates independent editable rows and regenerates numeric raw',()=>{
 const s=makeSession('2026-11-25','Тренировка',[row,{...row,name:'Тяга',setDetails:[{load:'60',reps:'12'},{load:'80',reps:'8'}]},{...row,name:'Мост',load:'',sets:'',reps:'',raw:'пустой гриф'}]);
 const draft=copySessionDraft(s);
 assert.equal(draft.title,s.title);assert.equal(draft.rows[0].raw,'');assert.equal(draft.rows[2].raw,'пустой гриф');
 draft.rows[1].setDetails[0].load='65';
 assert.equal(s.exercises[1].setDetails[0].load,60);
 const next=makeSession('2026-11-26',draft.title,draft.rows);
 assert.equal(next.date,'2026-11-26');assert.equal(next.exercises[1].setDetails[0].load,65);
 assert.equal(s.date,'2026-11-25');
});
test('volume totals all confirmed individual and grouped sets by exercise and day',()=>{
 const a=makeSession('2026-11-25','Тест',[{...row,load:'10',sets:'3',reps:'12'},{...row,setDetails:[{load:'20',reps:'10'},{load:'25',reps:'8'}]}]);
 const b=makeSession('2026-11-25','Вторая',[{...row,load:'15',sets:'2',reps:'10'},{...row,name:'Тяга'}]);
 const c=makeSession('2026-11-26','Тест',[{...row,load:'',sets:'',reps:'',raw:'без цифр'}]);
 assert.deepEqual(exerciseVolumeSeries([c,b,a],'жим'),[{date:'2026-11-25',sets:7,reps:74,volume:1060}]);
});
