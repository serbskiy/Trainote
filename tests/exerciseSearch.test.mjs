import {test} from 'node:test';
import assert from 'node:assert/strict';
import {searchExercises,EXERCISE_GROUPS,FULL_CATALOG} from '../src/utils/exerciseSearch.ts';
import {SOURCE_EXERCISES} from '../src/data/freeExerciseCatalog.ts';
import {validateCustomExercise} from '../src/utils/customExercises.ts';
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

test('all pinned source exercises are available without duplicate identifiers',()=>{
 assert.equal(SOURCE_EXERCISES.length,876);
 assert.ok(SOURCE_EXERCISES.every(e=>FULL_CATALOG.some(x=>x.id===e.id)));
 assert.equal(new Set(FULL_CATALOG.map(e=>e.id)).size,FULL_CATALOG.length);
 assert.ok(searchExercises('3/4 Sit-Up').some(e=>e.id==='3_4_Sit-Up'));
});
test('custom exercises use the same search and reject duplicate names',()=>{
 const item={id:'custom-a',...validateCustomExercise('Тяга специальная','Спина','особая тяга, спец')};
 assert.ok(searchExercises('спец','Спина',[item]).some(e=>e.id===item.id));
 assert.throws(()=>validateCustomExercise('Тяга специальная','Спина','',[item]));
 assert.throws(()=>validateCustomExercise('Жим штанги лежа','Грудь',''));
 assert.throws(()=>validateCustomExercise('Новое','Все',''));
});

test('expanded Russian labels retain stable IDs and English aliases',()=>{
 const expected=[['жим арнольда','Arnold_Dumbbell_Press'],['из ямы','Deficit_Deadlift'],['трэп грифом','Trap_Bar_Deadlift'],['рычажная тяга','Leverage_High_Row'],['гакк приседания','Hack_Squat']];
 for(const [q,id] of expected)assert.ok(searchExercises(q).some(e=>e.id===id),q);
 for(const id of ['Arnold_Dumbbell_Press','Deficit_Deadlift','Barbell_Bench_Press_-_Medium_Grip']){
  const source=SOURCE_EXERCISES.find(e=>e.id===id);
  const entry=FULL_CATALOG.find(e=>e.id===id);
  assert.match(entry.name,/[а-яё]/i);
  assert.ok(searchExercises(source.name).some(e=>e.id===id),source.name);
 }
 assert.ok(FULL_CATALOG.filter(e=>/[а-яё]/i.test(e.name)).length>=450);
});
test('equipment filters respect source metadata and group intersection',()=>{
 assert.ok(searchExercises('жим','Грудь',[],'Штанга').some(e=>e.id==='Barbell_Bench_Press_-_Medium_Grip'));
 assert.ok(!searchExercises('жим','Грудь',[],'Штанга').some(e=>e.id==='Dumbbell_Bench_Press'));
 assert.ok(searchExercises('','Спина',[],'Гантели').every(e=>e.group==='Спина'));
 assert.ok(searchExercises('','Все',[],'Другое / не указано').length>0);
});
