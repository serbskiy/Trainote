import {test} from 'node:test';
import assert from 'node:assert/strict';
import {monthDays,moveMonth,weeklyDates} from '../src/utils/calendarViews.ts';
test('month grid starts on Monday and spans month boundaries',()=>{
 const days=monthDays('2026-11-25');assert.equal(days.length,42);assert.equal(days[0],'2026-10-26');assert.ok(days.includes('2026-11-30'));assert.equal(moveMonth('2026-12-31',1),'2027-01-01');
});
test('finite weekly repeats cross month and leap day boundaries',()=>{
 assert.deepEqual(weeklyDates('2028-02-22',3),['2028-02-22','2028-02-29','2028-03-07']);assert.throws(()=>weeklyDates('2026-11-25',13));assert.throws(()=>weeklyDates('2026-02-30',2));
});
