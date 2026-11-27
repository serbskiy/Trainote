import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readScheduleSnapshot,assertScheduleParticipant,assertScheduleRange} from '../src/db/scheduleSnapshot.ts';
import {parseRecords,parseWeek} from '../src/utils/importData.ts';
test('calendar snapshot preserves participant scope, empty events, explicit counting and stable ordering',async()=>{
 const db=new DatabaseSync(':memory:');
 try{
  db.exec(`CREATE TABLE clients(id TEXT PRIMARY KEY,name TEXT);
  CREATE TABLE schedule_events(id TEXT PRIMARY KEY,title TEXT,kind TEXT,date TEXT,time TEXT,duration INTEGER,notes TEXT,status TEXT);
  CREATE TABLE schedule_participants(event_id TEXT,client_id TEXT);
  CREATE TABLE schedule_block_rules(event_id TEXT,counted INTEGER);
  INSERT INTO clients VALUES ('a','Same'),('b','Same');
  INSERT INTO schedule_events VALUES ('s','Split','split','2026-11-27','10:00',60,NULL,'scheduled'),('t','Task','task','2026-11-27','11:00',30,NULL,'scheduled'),('x','Other','personal','2026-11-28','10:00',60,NULL,'scheduled');
  INSERT INTO schedule_participants VALUES ('s','b'),('s','a'),('x','b');
  INSERT INTO schedule_block_rules VALUES ('s',0);`);
  db.exec('BEGIN');
  const result=await readScheduleSnapshot({all:async(sql,params=[])=>db.prepare(sql).all(...params)},'2026-11-27','2026-11-27');
  db.exec('COMMIT');
  assert.deepEqual(result.map(e=>[e.id,e.clientIds,e.countBlock,e.notes]),[['s',['a','b'],false,''],['t',[],false,'']]);
 }finally{db.close();}
});
test('calendar scope rejects invalid ranges and newly selected archived or missing clients',()=>{
 assert.throws(()=>assertScheduleRange('2026-11-28','2026-11-27'));
 assert.throws(()=>assertScheduleRange('2026-02-30','2026-03-01'));
 assert.throws(()=>assertScheduleParticipant(null,true));
 assert.throws(()=>assertScheduleParticipant({archived:1},false));
 assert.doesNotThrow(()=>assertScheduleParticipant({archived:1},true));
 assert.doesNotThrow(()=>assertScheduleParticipant({archived:0},false));
});
test('record import rejects ambiguous duplicate mapped columns and overflow cells',()=>{
 assert.throws(()=>parseRecords('name;имя;phone\nA;B;123','clients'),/Повторяющийся/);
 assert.throws(()=>parseRecords('name;phone\nA;123;extra','clients'),/пределами/);
 assert.equal(parseRecords('name;phone\nA;123;','clients').length,1);
});
test('weekly import refuses to silently drop filled cells without time headers',()=>{
 assert.throws(()=>parseWeek('ДЕНЬ / ВРЕМЯ\t07:00–07:30\tБез времени\nПонедельник\tSMART\tУчёба','2026-11-23'),/без времени/);
 assert.equal(parseWeek('ДЕНЬ / ВРЕМЯ\t07:00–07:30\tБез времени\nПонедельник\tSMART\t','2026-11-23').length,1);
});
