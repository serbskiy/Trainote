import {test} from 'node:test';
import assert from 'node:assert/strict';
import {progressTracks,progressAchievements,trackSeries} from '../src/utils/clientProgress.ts';
const session=(date,name,load,reps,unit='kg',catalogId)=>({date,title:'Test',exercises:[{name,raw:'',load,reps,sets:3,unit,catalogId,ambiguous:false}]});
test('records compare the same repetitions or same load, never first entry, future or unlike units',()=>{
 const t=progressTracks([session('2026-11-18','Жим',70,8),session('2026-11-23','Жим',75,8),session('2026-11-29','Жим',80,8),session('2026-12-03','Жим',100,8),session('2026-11-29','Жим',200,1,'lb'),session('2026-11-29','Канат',60,10)],'2026-12-01');
 const a=progressAchievements(t,'2026-12-01');assert.equal(a.records.length,1);assert.equal(a.weekly.length,1);assert.equal(a.comparable,1);assert.equal(a.records[0].before.load,75);assert.equal(a.records[0].after.load,80);assert.equal(t[0].name,'Жим');
 assert.deepEqual(trackSeries(t[0],'2026-11-01','load',8,0).map(p=>p.load),[70,75,80]);
});
test('fewer reps at higher weight do not prove improvement; same load rep record does',()=>{
 const t=progressTracks([session('2026-11-23','Жим',70,8),session('2026-11-29','Жим',80,3),session('2026-11-30','Жим',70,10),session('2026-11-23','Канат',20,8,'unspecified'),session('2026-11-29','Канат',30,8,'unspecified')],'2026-12-01');
 const a=progressAchievements(t,'2026-12-01');assert.equal(a.records.length,1);assert.equal(a.records[0].kind,'reps');assert.equal(a.records[0].after.reps,10);
});
test('bodyweight repetitions and lower assistance are improvements, one record per track',()=>{
 const t=progressTracks([session('2026-11-23','Подтягивания',0,5,'bodyweight'),session('2026-11-29','Подтягивания',0,7,'bodyweight'),session('2026-11-23','Гравитрон',40,8,'assistance_kg'),session('2026-11-29','Гравитрон',30,8,'assistance_kg'),session('2026-11-29','Гравитрон',30,8,'assistance_kg')],'2026-12-01');
 const a=progressAchievements(t,'2026-12-01');assert.equal(a.records.length,2);assert.equal(a.weekly.length,2);assert.equal(a.records.find(x=>x.unit==='assistance_kg').percent,null);
});
