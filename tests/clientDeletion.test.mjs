import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {CLIENT_DELETE_SQL} from '../src/db/clientDeletion.ts';
import {SCHEDULE_MIGRATION} from '../src/db/scheduleSchema.ts';
import {SCHEMA} from '../src/db/schema.ts';
test('permanent deletion preserves other participants and valid shared sessions',()=>{
 const db=new DatabaseSync(':memory:');
 try {
  db.exec('PRAGMA foreign_keys=ON;'+SCHEMA+SCHEDULE_MIGRATION);
  db.exec("INSERT INTO clients(id,name,created_at,updated_at) VALUES ('a','A','x','x'),('b','B','x','x'),('c','C','x','x');");
  const add=db.prepare("INSERT INTO schedule_events(id,title,kind,date,time,duration,status,created_at,updated_at) VALUES(?,?,?,'2026-11-25','10:00',60,'scheduled','x','x')");
  for(const [id,kind] of [['solo','personal'],['split','split'],['group','group'],['other','personal'],['intro','intro']])add.run(id,id,kind);
  db.exec("INSERT INTO schedule_participants VALUES ('solo','a'),('split','a'),('split','b'),('group','a'),('group','b'),('group','c'),('other','c'),('intro','a');");
  db.exec("INSERT INTO journal_sessions VALUES ('j','a','2026-11-25','Тест','fingerprint','x'); INSERT INTO journal_exercises(id,session_id,position,raw,name) VALUES ('e','j',0,'Жим','Жим');");
  db.exec('BEGIN;');
  for(const sql of CLIENT_DELETE_SQL)db.prepare(sql).run(...(sql.includes('<> ?')?['a','a']:['a']));
  db.exec('COMMIT;');
  assert.equal(db.prepare("SELECT id FROM clients WHERE id='a'").get(),undefined);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM journal_sessions").get().n,0);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM journal_exercises").get().n,0);
  assert.equal(db.prepare("SELECT id FROM schedule_events WHERE id='solo'").get(),undefined);
  assert.equal(db.prepare("SELECT kind FROM schedule_events WHERE id='split'").get().kind,'personal');
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM schedule_participants WHERE event_id='group'").get().n,2);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM schedule_events WHERE id IN ('other','intro')").get().n,2);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM schedule_participants WHERE client_id='a'").get().n,0);
 }finally{db.close();}
});

test('deleting a client removes only their personal templates, preserving shared and copied templates',()=>{
 const db=new DatabaseSync(':memory:');try{db.exec('PRAGMA foreign_keys=ON;'+SCHEMA+SCHEDULE_MIGRATION);db.exec("INSERT INTO clients(id,name,created_at,updated_at) VALUES('a','A','x','x'),('b','B','x','x')");const rows=[{name:'Жим',sets:'3',reps:'10'}],insert=db.prepare('INSERT INTO workout_templates VALUES(?,?,?,?)');insert.run('shared','S',JSON.stringify(rows),'x');for(const id of ['a','b'])insert.run(id,id,JSON.stringify({version:1,clientId:id,rows}),'x');db.exec('BEGIN');for(const sql of CLIENT_DELETE_SQL)db.prepare(sql).run(...(sql.includes('<> ?')?['a','a']:['a']));db.exec('COMMIT');assert.deepEqual(db.prepare('SELECT id FROM workout_templates ORDER BY id').all().map(r=>r.id),['b','shared']);}finally{db.close();}
});
