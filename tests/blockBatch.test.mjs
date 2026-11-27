import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {SCHEMA} from '../src/db/schema.ts';
import {SCHEDULE_MIGRATION} from '../src/db/scheduleSchema.ts';
import {reconcileBlocks} from '../src/db/blockEngine.ts';
import {reconcileBlocksReference} from './fixtures/blockEngineReference.mjs';

function database(){
 const db=new DatabaseSync(':memory:');
 db.exec('PRAGMA foreign_keys=ON;'+SCHEMA+SCHEDULE_MIGRATION);
 return db;
}
function connection(db,calls={reads:0,writes:0}){
 return {all:async(sql,p=[])=>{calls.reads++;return db.prepare(sql).all(...p);},run:async(sql,p=[])=>{calls.writes++;return db.prepare(sql).run(...p);}};
}
function state(db){
 return {
  debits:db.prepare('SELECT * FROM block_debits ORDER BY event_id,client_id').all(),
  events:db.prepare('SELECT id,status,updated_at FROM schedule_events ORDER BY id').all(),
  rules:db.prepare('SELECT * FROM schedule_block_rules ORDER BY event_id').all(),
 };
}
function seed(db,variant){
 const c=db.prepare("INSERT INTO clients(id,name,created_at,updated_at) VALUES(?,?,'x','x')");
 const b=db.prepare('INSERT INTO training_blocks VALUES(?,?,?,?,?,?,?,?,?)');
 const e=db.prepare("INSERT INTO schedule_events(id,title,kind,date,time,duration,status,created_at,updated_at) VALUES(?,?,?,?,?,60,?,'x','x')");
 const p=db.prepare('INSERT INTO schedule_participants VALUES(?,?)');
 const r=db.prepare('INSERT INTO schedule_block_rules VALUES(?,?)');
 for(const owner of ['a','b','c']){
  c.run(owner,owner);
  b.run(owner+'-open',owner,'open',6,variant%3,'2026-11-20',null,'2026-11-20 09:00:00',0);
  b.run(owner+'-short',owner,'short',3,0,'2026-11-21','2026-11-25','2026-11-21 09:00:00',0);
  b.run(owner+'-late',owner,'late',4,variant%2,'2026-11-24','2026-11-28','2026-11-24 12:00:00',0);
  b.run(owner+'-closed',owner,'closed',5,0,'2026-11-20',null,'2026-11-20 08:00:00',1);
  b.run(owner+'-tie',owner,'tie',2,0,'2026-11-21','2026-11-25','2026-11-21 09:00:00',0);
 }
 const kinds=['personal','split','group','online','intro','task','personal_task'];
 const statuses=['scheduled','completed','cancelled','no_show'];
 for(let i=0;i<140;i++){
  const id='e'+String(i).padStart(3,'0'),kind=kinds[(i+variant)%kinds.length],status=statuses[(i*3+variant)%statuses.length];
  const date='2026-11-'+String(20+(i%10)),time=i%2?'14:00':'08:00';
  e.run(id,id,kind,date,time,status);
  if(kind!=='task'&&kind!=='personal_task'){
   const owner=['a','b','c'][i%3];p.run(id,owner);
   if(kind==='split'||kind==='group')p.run(id,['a','b','c'][(i+1)%3]);
  }
  if(i%3===0)r.run(id,i%2);
 }
 // Explicitly exercise expired/closed blocks and preservation of an existing valid debit.
 e.run('preserved','preserved','personal','2026-11-22','10:00','completed');p.run('preserved','a');
 db.exec("INSERT INTO block_debits VALUES('preserved','a','a-closed')");
}
test('batched block assignment matches previous engine on overlapping blocks, stable debits and edits',async()=>{
 for(let variant=0;variant<12;variant++){
  const a=database(),b=database();
  try{
   seed(a,variant);seed(b,variant);
   for(const now of ['2026-11-25 13:00:00','2026-11-29 18:00:00']){
    await reconcileBlocksReference(connection(a),now);
    await reconcileBlocks(connection(b),now);
    assert.deepEqual(state(b),state(a),'variant '+variant+' at '+now);
    // Reschedule and cancel existing events, and verify idempotence.
    for(const db of [a,b])db.exec("UPDATE schedule_events SET status='cancelled' WHERE id='preserved'; UPDATE schedule_events SET date='2026-11-30',status='scheduled' WHERE id='e004'");
    await reconcileBlocksReference(connection(a),now);
    await reconcileBlocks(connection(b),now);
    assert.deepEqual(state(b),state(a),'after edit '+variant);
    const previous=state(b);await reconcileBlocks(connection(b),now);assert.deepEqual(state(b),previous);
   }
  }finally{a.close();b.close();}
 }
});
test('100 clients and 10000 completed events allocate capacity without per-event queries',async t=>{
 const db=database(),calls={reads:0,writes:0};
 try{
  const c=db.prepare("INSERT INTO clients(id,name,created_at,updated_at) VALUES(?,?,'x','x')");
  const b=db.prepare("INSERT INTO training_blocks VALUES(?,?,'block',100,0,'2026-11-20',NULL,'2026-11-20 00:00:00',0)");
  const e=db.prepare("INSERT INTO schedule_events VALUES(?,?,'personal','2026-11-21','10:00',60,NULL,'completed','x','x')");
  const p=db.prepare('INSERT INTO schedule_participants VALUES(?,?)');
  db.exec('BEGIN');
  for(let i=0;i<100;i++){
   const id='c'+i;c.run(id,id);b.run('b'+id,id);
   for(let j=0;j<100;j++){const eid=id+'-e'+j;e.run(eid,eid);p.run(eid,id);}
  }
  db.exec('COMMIT');
  const start=performance.now();
  await reconcileBlocks(connection(db,calls),'2026-11-27 12:00:00');
  t.diagnostic('10000 debit assignments: '+(performance.now()-start).toFixed(2)+' ms; '+calls.reads+' reads, '+calls.writes+' writes');
  assert.equal(calls.reads,1);assert.equal(calls.writes,103);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM block_debits').get().n,10000);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM (SELECT block_id FROM block_debits GROUP BY block_id HAVING COUNT(*)<>100)').get().n,0);
  assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);
  calls.reads=0;calls.writes=0;
  await reconcileBlocks(connection(db,calls),'2026-11-27 12:00:00');
  assert.equal(calls.reads,1);assert.equal(calls.writes,3);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM block_debits').get().n,10000);
 }finally{db.close();}
});
