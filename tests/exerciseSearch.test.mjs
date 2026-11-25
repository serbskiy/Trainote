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

test('catalog includes commonly used gym equipment and Russian aliases',()=>{
 for(const [query,id] of [['гакк','trainote_hack_squat'],['маятник','trainote_pendulum_squat'],['гравитрон','trainote_assisted_pullup'],['скамья скотта','trainote_preacher_curl'],['палоф','trainote_pallof_press'],['болг','trainote_bulgarian_split_squat']])assert.ok(searchExercises(query).some(e=>e.id===id),query);
 const all=searchExercises('');assert.ok(all.length>=80);assert.equal(new Set(all.map(e=>e.id)).size,all.length);
});
