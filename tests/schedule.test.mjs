import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {SCHEDULE_MIGRATION} from '../src/db/scheduleSchema.ts';
import {validateEvent,overlaps,validDate,endTime,scheduleConflicts,eventDaySegment,eventsOnDay} from '../src/utils/schedule.ts';
const e={title:'Тест',kind:'personal',date:'2026-11-25',time:'10:00',duration:60,notes:'',status:'scheduled',clientIds:['a']};
test('participant and date rules',()=>{
 assert.equal(validateEvent(e),null);assert.ok(validateEvent({...e,clientIds:[]}));
 assert.equal(validateEvent({...e,kind:'split',clientIds:['a','b']}),null);assert.ok(validateEvent({...e,kind:'split',clientIds:['a','a']}));
 assert.equal(validateEvent({...e,kind:'personal_task',clientIds:[]}),null);assert.equal(validateEvent({...e,kind:'group',clientIds:[]}),null);
 assert.ok(validateEvent({...e,time:'24:00'}));assert.ok(validateEvent({...e,duration:0}));assert.equal(validateEvent({...e,time:'23:30',duration:60}),null);
 assert.equal(validDate('2026-02-30'),false);assert.equal(validDate('2028-02-29'),true);
});
test('adjacent events are not overlaps',()=>{assert.equal(overlaps(e,{...e,time:'11:00'}),false);assert.equal(overlaps(e,{...e,time:'10:55'}),true);assert.equal(overlaps(e,{...e,date:'2026-11-26'}),false);assert.equal(endTime('10:00',55),'10:55');});
test('migration preserves legacy events and does not overwrite edits',()=>{
 const db=new DatabaseSync(':memory:');
 try{
  db.exec("PRAGMA foreign_keys=ON; CREATE TABLE clients(id TEXT PRIMARY KEY); CREATE TABLE workouts(id TEXT PRIMARY KEY,client_id TEXT,date TEXT,time TEXT,duration INTEGER,type TEXT,notes TEXT,completed INTEGER,created_at TEXT,updated_at TEXT); INSERT INTO clients VALUES ('a'); INSERT INTO workouts VALUES ('w','a','2026-11-25','10:00',60,'Силовая','note',1,'created','updated');");
  db.exec('BEGIN;'+SCHEDULE_MIGRATION+'COMMIT;');
  assert.equal(db.prepare("SELECT status FROM schedule_events WHERE id='w'").get().status,'completed');
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM schedule_participants').get().n,1);
  db.exec("UPDATE schedule_events SET title='Изменено' WHERE id='w';");
  db.exec('BEGIN;'+SCHEDULE_MIGRATION+'COMMIT;');
  assert.equal(db.prepare("SELECT title FROM schedule_events WHERE id='w'").get().title,'Изменено');
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM schedule_events').get().n,1);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM workouts').get().n,1);
 }finally{db.close();}
});

test('batch report rejects exact duplicates and counts active overlaps',()=>{
 const existing=[e,{...e,title:'Отмена',time:'12:00',status:'cancelled'}];
 const drafts=[{...e,title:'  тест  '},{...e,title:'Пересечение',time:'10:30'},{...e,title:'После',time:'11:30'},{...e,title:'Позже',time:'12:30'}];
 assert.deepEqual(scheduleConflicts(drafts,existing),{duplicates:1,conflicts:0+1});
});

test('overnight event projects onto both dates, but remains one logical event',()=>{
 const night={...e,time:'23:30',duration:90};
 assert.deepEqual(eventDaySegment(night,'2026-11-25'),{start:1410,end:1440,continuation:false,continues:true});
 assert.deepEqual(eventDaySegment(night,'2026-11-26'),{start:0,end:60,continuation:true,continues:false});
 assert.equal(eventDaySegment(night,'2026-11-27'),null);
 assert.deepEqual(eventsOnDay([night],'2026-11-26'),[night]);
 assert.equal(overlaps(night,{...e,date:'2026-11-26',time:'00:30'}),true);
 assert.equal(overlaps(night,{...e,date:'2026-11-26',time:'01:00'}),false);
 assert.equal(overlaps({...night,duration:30},{...e,date:'2026-11-26',time:'00:00'}),false);
 assert.equal(endTime('23:30',90),'01:00 (+1 день)');
 assert.equal(scheduleConflicts([{...e,date:'2026-11-26',time:'00:30'}],[night]).conflicts,1);
});
