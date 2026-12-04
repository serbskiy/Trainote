import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {SCHEMA} from '../src/db/schema.ts';
import {SCHEDULE_MIGRATION} from '../src/db/scheduleSchema.ts';
import {journalScope,JOURNAL_PAGE_SIZE} from '../src/db/journalScope.ts';
test('journal SQL scope stays bounded and isolated with 100 clients and 10000 sessions',()=>{
 const db=new DatabaseSync(':memory:');
 try{
  db.exec('PRAGMA foreign_keys=ON;'+SCHEMA+SCHEDULE_MIGRATION+'BEGIN;');
  const client=db.prepare('INSERT INTO clients(id,name,created_at,updated_at) VALUES(?,?,?,?)');
  const session=db.prepare('INSERT INTO journal_sessions VALUES(?,?,?,?,?,?)');
  const exercise=db.prepare('INSERT INTO journal_exercises(id,session_id,position,raw,name,load,sets,reps,ambiguous) VALUES(?,?,0,?,?,50,3,10,0)');
  const set=db.prepare('INSERT INTO journal_sets VALUES(?,0,50,10)');
  for(let i=0;i<100;i++){
   const id='client-'+i;client.run(id,id,'x','x');
   for(let j=0;j<100;j++){
    const key=id+'-'+String(j).padStart(3,'0'),date='2026-11-'+String(1+j%28).padStart(2,'0');
    session.run(key,id,date,'Тренировка',key,'x');exercise.run(key,key,'Жим','Жим');set.run(key);
   }
  }
  db.exec('COMMIT;');
  const ids=[];
  for(let page=0;page<5;page++){
   const {prefix,where,args}=journalScope({clientId:'client-42',page});
   const rows=db.prepare(prefix+'SELECT s.id,s.client_id FROM journal_sessions s'+where+' ORDER BY s.date DESC,s.created_at DESC,s.id').all(...args);
   assert.equal(rows.length,page===4?20:21);
   assert.ok(rows.every(r=>r.client_id==='client-42'));
   const exercises=db.prepare(prefix+'SELECT e.id FROM journal_exercises e JOIN journal_sessions s ON s.id=e.session_id'+where).all(...args);
   const sets=db.prepare(prefix+'SELECT j.exercise_id FROM journal_sets j JOIN journal_exercises e ON e.id=j.exercise_id JOIN journal_sessions s ON s.id=e.session_id'+where).all(...args);
   assert.deepEqual(exercises.map(r=>r.id).sort(),rows.map(r=>r.id).sort());
   assert.deepEqual(sets.map(r=>r.exercise_id).sort(),rows.map(r=>r.id).sort());
   ids.push(...rows.slice(0,JOURNAL_PAGE_SIZE).map(r=>r.id));
  }
  assert.equal(new Set(ids).size,100);
  const {prefix,where,args}=journalScope({clientId:'client-42',from:'2026-11-10',to:'2026-11-12'});
  const filtered=db.prepare(prefix+'SELECT s.date,s.client_id FROM journal_sessions s'+where).all(...args);
  assert.equal(filtered.length,12);assert.ok(filtered.every(r=>r.client_id==='client-42'&&r.date>='2026-11-10'&&r.date<='2026-11-12'));
  assert.throws(()=>journalScope({page:0}));assert.throws(()=>journalScope({clientId:'a',page:-1}));
  assert.throws(()=>journalScope({from:'2026-02-30'}));
 }finally{db.close();}
});
