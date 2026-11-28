import {test} from 'node:test';
import assert from 'node:assert/strict';
import {reminderPlans,reminderRange,REMINDER_LIMIT} from '../src/utils/reminderPlans.ts';
import {DEFAULT_NOTIFICATION_PREFERENCES as prefs} from '../src/utils/notificationPreferences.ts';
const now=new Date(2026,10,26,12).getTime();
const event=(id,status='scheduled',kind='personal',date='2026-11-27',time='10:00')=>({id,status,kind,date,time,title:'Private client'});
const block={id:'b',total:8,used:3,start_date:'2026-11-01',end_date:'2026-11-28',closed:0};
test('reminders include only scheduled trainer sessions and active block expiries, no private names',()=>{
 const plans=reminderPlans([event('a'),event('b','cancelled'),event('c','no_show'),event('d','completed'),event('e','scheduled','own_workout'),event('f','scheduled','split')],[block,{...block,id:'closed',closed:1},{...block,id:'used',used:8}],prefs,now);
 assert.deepEqual(plans.map(p=>p.key).sort(),['block:b','event:a','event:f','tomorrow:2026-11-27']);
 assert.equal(plans.find(p=>p.key==='event:a').at,new Date(2026,10,27,9,45).getTime());
 assert.equal(plans.find(p=>p.key==='tomorrow:2026-11-27').at,new Date(2026,10,26,20).getTime());
 assert.ok(!JSON.stringify(plans).includes('Private client'));
 assert.deepEqual(reminderPlans([event('a')],[block],{...prefs,enabled:false},now),[]);
 assert.deepEqual(reminderPlans([event('a')],[block],{...prefs,upcoming:false,tomorrow:false,blocks:false},now),[]);
});
test('past alerts are skipped, changes replace trigger, and pending count is bounded',()=>{
 const a=reminderPlans([event('a','scheduled','personal','2026-11-26','12:05')],[],prefs,now);
 assert.equal(a.find(x=>x.key==='event:a').at,new Date(2026,10,26,12,4).getTime());
 const old=reminderPlans([event('a')],[],prefs,now).find(x=>x.key==='event:a');
 const changed=reminderPlans([event('a','scheduled','personal','2026-11-27','11:00')],[],prefs,now).find(x=>x.key==='event:a');
 assert.equal(old.key,changed.key);assert.notEqual(old.at,changed.at);
 const many=Array.from({length:100},(_,i)=>event(String(i)));
 assert.equal(reminderPlans(many,[],prefs,now).length,REMINDER_LIMIT);
 assert.deepEqual(reminderRange(now),{from:'2026-11-24',to:'2026-12-10'});
});

test('lead time is configurable, close booking receives stable fallback, ended sessions excluded',()=>{
 const p={...prefs,upcomingMinutes:30,tomorrow:false};
 assert.equal(reminderPlans([event('a')],[],p,now)[0].at,new Date(2026,10,27,9,30).getTime());
 const close=event('b','scheduled','personal','2026-11-26','12:05');
 const first=reminderPlans([close],[],p,now)[0],second=reminderPlans([close],[],p,now+30000)[0];assert.deepEqual(first,second);
 assert.deepEqual(reminderPlans([close],[],p,now+6*60000),[]);
});
test('wellbeing deduplicates completed participant sessions by next morning and excludes cancellations and personal tasks',()=>{
 const p={...prefs,upcoming:false,tomorrow:false,blocks:false,wellbeing:true};
 const e={...event('a','completed','personal','2026-11-26','10:00'),clientIds:['private'],duration:60};
 const plans=reminderPlans([e,{...e,id:'b'},{...e,id:'c',status:'cancelled'},{...e,id:'d',kind:'own_workout'},{...e,id:'e',clientIds:[]}],[],p,now);
 assert.equal(plans.length,1);assert.equal(plans[0].at,new Date(2026,10,27,9,30).getTime());assert.ok(!JSON.stringify(plans).includes('private'));
 assert.deepEqual(reminderPlans([e],[],{...p,wellbeing:false},now),[]);
});
