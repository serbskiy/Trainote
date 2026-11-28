import {test} from 'node:test';
import assert from 'node:assert/strict';
import {analyticsRange,trainerAnalytics,validateAnalyticsRange,clientPeriodAnalytics} from '../src/utils/trainerAnalytics.ts';
test('analytics date ranges include today and cross month boundary',()=>{
 assert.deepEqual(analyticsRange(new Date(2026,10,2,12),7),{from:'2026-10-27',to:'2026-11-02'});
});
test('trainer metrics exclude personal events, preserve status and count split once',()=>{
 const make=(kind,status,date='2026-11-25',clientIds=['a'],duration=60)=>({kind,status,date,clientIds,duration});
 const events=[make('split','completed',undefined,['a','b']),make('online','completed',undefined,['a'],30),make('personal','cancelled'),make('intro','no_show'),make('group','scheduled'),make('own_workout','completed'),make('personal','completed','2026-11-01')];
 const s=trainerAnalytics(events,[{archived:0,trainingFormat:'online'},{archived:0,trainingFormat:'offline'},{archived:0},{archived:1,trainingFormat:'online'}],'2026-11-19','2026-11-25');
 assert.deepEqual(s,{active:3,archived:1,online:1,offline:1,unspecified:1,completed:2,scheduled:1,cancelled:1,noShow:1,minutes:90,served:2,days:[{date:'2026-11-25',count:2,minutes:90}]});
});

test('custom periods validate ordering, leap days, maximum inclusive size and future dates',()=>{
 assert.equal(validateAnalyticsRange('2024-01-01','2024-12-31','2026-11-28'),null);
 for(const [a,b] of [['2024-01-01','2025-01-01'],['2026-11-29','2026-11-29'],['2026-11-25','2026-11-24'],['2026-02-30','2026-03-01']])assert.ok(validateAnalyticsRange(a,b,'2026-11-28'));
});
test('conversion counts unique intro clients, only subsequent completed training and participant-specific debits',()=>{
 const make=(id,kind,time,clientIds,status='completed',date='2026-11-25')=>({id,kind,status,date,time,clientIds,duration:60});
 const clients=['a','b','c','d','e'].map(id=>({id,name:id,archived:id==='d'?1:0}));
 const events=[make('pre','personal','08:00',['a']),make('i1','intro','10:00',['a']),make('i2','intro','11:00',['a']),make('i3','intro','10:00',['b']),make('i4','intro','10:00',['d']),make('anon','intro','10:00',[]),make('no','intro','10:00',['c'],'no_show'),make('overlap','personal','10:30',['b']),make('regular','split','12:00',['a','d']),make('cancel','personal','12:00',['b'],'cancelled'),make('task','task','13:00',['b']),make('future','personal','12:00',['b'],'completed','2026-11-29')];
 const s=clientPeriodAnalytics(events,clients,[{event_id:'regular',client_id:'a'},{event_id:'pre',client_id:'a'},{event_id:'cancel',client_id:'b'}],'2026-11-19','2026-11-25');
 assert.equal(s.cohort,3);assert.equal(s.converted,2);assert.equal(s.blockConverted,1);assert.equal(s.conversion,67);assert.equal(s.blockConversion,33);assert.equal(s.anonymousIntros,1);
 assert.deepEqual(s.attended.map(c=>c.id),['a','b']);assert.deepEqual(s.inactive.map(c=>c.id),['c','e']);
 const empty=clientPeriodAnalytics([],clients,[],'2026-11-19','2026-11-25');assert.equal(empty.conversion,null);assert.equal(empty.blockConversion,null);
});
test('overnight intro must finish before follow-up to count conversion',()=>{
 const clients=[{id:'a',name:'A',archived:0}];
 const intro={id:'i',kind:'intro',status:'completed',date:'2026-11-25',time:'23:30',duration:90,clientIds:['a']};
 const next={...intro,id:'p',kind:'personal',date:'2026-11-26',time:'00:30'};
 assert.equal(clientPeriodAnalytics([intro,next],clients,[],'2026-11-25','2026-11-26').converted,0);
 assert.equal(clientPeriodAnalytics([intro,{...next,time:'01:00'}],clients,[],'2026-11-25','2026-11-26').converted,1);
});
