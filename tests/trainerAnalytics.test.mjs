import {test} from 'node:test';
import assert from 'node:assert/strict';
import {analyticsRange,trainerAnalytics} from '../src/utils/trainerAnalytics.ts';
test('analytics date ranges include today and cross month boundary',()=>{
 assert.deepEqual(analyticsRange(new Date(2026,10,2,12),7),{from:'2026-10-27',to:'2026-11-02'});
});
test('trainer metrics exclude personal events, preserve status and count split once',()=>{
 const make=(kind,status,date='2026-11-25',clientIds=['a'],duration=60)=>({kind,status,date,clientIds,duration});
 const events=[make('split','completed',undefined,['a','b']),make('online','completed',undefined,['a'],30),make('personal','cancelled'),make('intro','no_show'),make('group','scheduled'),make('own_workout','completed'),make('personal','completed','2026-11-01')];
 const s=trainerAnalytics(events,[{archived:0,trainingFormat:'online'},{archived:0,trainingFormat:'offline'},{archived:0},{archived:1,trainingFormat:'online'}],'2026-11-19','2026-11-25');
 assert.deepEqual(s,{active:3,archived:1,online:1,offline:1,unspecified:1,completed:2,scheduled:1,cancelled:1,noShow:1,minutes:90,served:2,days:[{date:'2026-11-25',count:2,minutes:90}]});
});
