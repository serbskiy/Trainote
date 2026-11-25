import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeSession,exerciseSeries} from '../src/utils/journalEntry.ts';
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
