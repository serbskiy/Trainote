import {test} from 'node:test';
import assert from 'node:assert/strict';
import {achievementHistory,achievementCohort} from '../src/utils/achievementModel.ts';
import {progressTracks} from '../src/utils/clientProgress.ts';
const today='2026-12-04';
const s=(date,load,reps=8,unit='kg',catalogId='Barbell_Bench_Press_-_Medium_Grip',clientId='a')=>({clientId,date,title:'test',exercises:[{name:'Жим',raw:'',load,reps,sets:3,unit,catalogId,ambiguous:false}]});
const history=rows=>achievementHistory(progressTracks(rows,today),today);
test('first workout establishes baseline, same-day sets cannot unlock progress',()=>{
 const h=history([s('2026-11-20',60),s('2026-11-20',80),s('2026-11-21',82.5)]);
 assert.equal(h.earned.length,0);assert.equal(h.eligible.includes('load_gain_5'),true);
});
test('meaningful records retain dates; global milestone and cumulative gain unlock once',()=>{
 const rows=[s('2026-11-20',80),s('2026-11-22',85),s('2026-11-24',90),s('2026-11-28',100),s('2026-11-30',100),s('2026-12-05',120)];
 const h=history(rows);
 assert.equal(h.earned.find(x=>x.id==='load_gain_5').date,'2026-11-22');
 assert.equal(h.earned.find(x=>x.id==='load_gain_25').date,'2026-11-28');
 assert.equal(h.earned.find(x=>x.id==='bench_100').date,'2026-11-28');
 assert.equal(h.records.filter(x=>x.id==='load_gain_5').length,3);
 assert.equal(history(rows.filter(x=>x.date!=='2026-11-28'&&x.date!=='2026-11-30')).earned.some(x=>x.id==='bench_100'),false);
});
test('rep gain, assistance and absolute milestones respect exercise identity and units',()=>{
 const h=history([s('2026-11-20',0,5,'bodyweight','Pullups'),s('2026-11-22',0,7,'bodyweight','Pullups'),s('2026-11-20',40,8,'assistance_kg','Pullups'),s('2026-11-22',35,8,'assistance_kg','Pullups'),s('2026-11-22',100,8,'machine'),s('2026-11-22',100,8,'kg','Dumbbell_Bench_Press')]);
 assert.deepEqual(h.earned.map(x=>x.id).sort(),['assistance_reduced_10','rep_gain_2']);
 assert.equal(history([s('2026-11-20',225,1,'lb')]).earned[0].id,'bench_100');
});
test('rarity is scoped to distinct active clients with comparable evidence; missing history is not failure',()=>{
 const r=achievementCohort([{id:'a',archived:0},{id:'b',archived:0},{id:'c',archived:0},{id:'d',archived:1}],[s('2026-11-20',80),s('2026-11-22',85),s('2026-11-20',80,8,'kg',undefined,'b'),s('2026-11-22',80,8,'kg',undefined,'b'),s('2026-11-20',100,8,'kg',undefined,'d')],today);
 assert.deepEqual(r.rarity.find(x=>x.id==='load_gain_5'),{id:'load_gain_5',earned:1,eligible:2,total:3,percent:50});
 assert.equal(r.rarity.find(x=>x.id==='rep_gain_2').percent,0);assert.equal(r.rarity.find(x=>x.id==='deadlift_200').percent,null);
});
