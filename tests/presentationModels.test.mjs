import {test} from 'node:test';
import assert from 'node:assert/strict';
import {workdayModel} from '../src/utils/workdayModel.ts';
import {regularityModel} from '../src/utils/regularityModel.ts';
import {clientProgressModel} from '../src/utils/progressModel.ts';
const d='2026-12-04';
const e=(kind,status,time,date=d)=>({kind,status,time,date,duration:60});
test('home view model retains original totals, excludes cancelled/no-show, sorts next event and classifies categories',()=>{
 const m=workdayModel([e('personal','scheduled','15:00'),e('task','scheduled','12:00'),e('own_workout','completed','08:00'),e('personal','cancelled','13:00'),e('split','no_show','14:00'),e('personal','scheduled','09:00','2026-12-05')],d,'10:00');
 assert.equal(m.total,3);assert.equal(m.completed,1);assert.equal(m.remaining,2);assert.equal(m.duration,180);assert.equal(m.next.kind,'task');assert.equal(m.categories.personal.completed,1);assert.equal(m.categories.training.total,1);
 assert.equal(workdayModel([],d,'10:00').ratio,0);
});
test('regularity counts distinct evidence days, neutral rest, missed plans and pending today',()=>{
 const m=regularityModel({from:'2026-11-28',today:d,activeDates:['2026-11-28','2026-11-28','2026-11-30','2026-12-03','2026-12-05'],plannedDates:['2026-11-28','2026-11-30','2026-12-02','2026-12-03',d]});
 assert.deepEqual(m.days.map(x=>x.state),['active','rest','active','rest','missed','active','pending']);assert.equal(m.best,2);assert.equal(m.current,1);assert.equal(m.total,3);
});
test('progress model preserves 30-day comparison for all history and counts trend directions',()=>{
 const s=(date,load)=>({date,title:'Test',exercises:[{name:'Жим',raw:'',load,reps:8,sets:3,unit:'kg',ambiguous:false}]});
 const m=clientProgressModel([s('2026-11-27',70),s(d,80),s('2026-12-05',120)],d,7);
 assert.equal(m.trainingCount,1);assert.equal(m.directions.up,1);assert.equal(m.trends[0].after.load,80);
 const all=clientProgressModel([s('2026-11-01',60),s(d,80)],d,0);assert.equal(all.trainingCount,2);assert.equal(all.comparisonDays,30);
});
