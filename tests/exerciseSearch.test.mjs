import {test} from 'node:test';
import assert from 'node:assert/strict';
import {searchExercises,EXERCISE_GROUPS} from '../src/utils/exerciseSearch.ts';
test('localized catalogue finds aliases, case and e/ё',()=>{
 assert.equal(searchExercises('РУМЫНКА')[0].id,'Romanian_Deadlift');
 assert.equal(searchExercises('платформа')[0].id,'Leg_Press');
 assert.ok(searchExercises('жим лежа').some(e=>e.id==='Barbell_Bench_Press_-_Medium_Grip'));
 assert.ok(searchExercises('')[0]);assert.ok(EXERCISE_GROUPS.includes('Спина'));
 assert.ok(searchExercises('','Спина').every(e=>e.group==='Спина'));
 assert.equal(searchExercises('不存在').length,0);
});
