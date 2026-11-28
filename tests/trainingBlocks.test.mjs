import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {SCHEMA} from '../src/db/schema.ts';
import {SCHEDULE_MIGRATION} from '../src/db/scheduleSchema.ts';
import {reconcileBlocks} from '../src/db/blockEngine.ts';
import {validateBlock,validateBlockEdit} from '../src/utils/trainingBlocks.ts';
test('block validation',()=>{
 assert.doesNotThrow(()=>validateBlock({name:'8',total:8,initialUsed:2,startDate:'2026-11-25',endDate:'2026-12-25'}));
 assert.throws(()=>validateBlock({name:'8',total:8,initialUsed:9,startDate:'2026-11-25',endDate:''}));
});
test('completion, split, stable deductions, cancellation, reschedule, opt-out and no retroactive charge',async()=>{
 const db=new DatabaseSync(':memory:');
 try{
  db.exec('PRAGMA foreign_keys=ON;'+SCHEMA+SCHEDULE_MIGRATION);
  db.exec("INSERT INTO clients(id,name,created_at,updated_at) VALUES('a','A','x','x'),('b','B','x','x'); INSERT INTO training_blocks VALUES('ba','a','8',8,1,'2026-11-25','2026-12-25','2026-11-25 09:00:00',0),('bb','b','8',8,0,'2026-11-25',NULL,'2026-11-25 09:00:00',0);");
  const add=db.prepare("INSERT INTO schedule_events(id,title,kind,date,time,duration,status,created_at,updated_at) VALUES(?,?,?,'2026-11-25',?,60,?,'x','x')");
  add.run('old','old','personal','08:00','scheduled');add.run('split','split','split','10:00','scheduled');add.run('intro','intro','intro','11:00','scheduled');add.run('future','future','personal','18:00','scheduled');add.run('cancelled','cancelled','personal','09:00','cancelled');add.run('group','group','group','11:00','scheduled');add.run('optout','optout','personal','11:00','scheduled');
  db.exec("INSERT INTO schedule_participants VALUES('old','a'),('split','a'),('split','b'),('intro','a'),('future','a'),('cancelled','a'),('group','a'),('optout','a'); INSERT INTO schedule_block_rules VALUES('group',1),('optout',0);");
  const c={all:async(sql,p=[])=>db.prepare(sql).all(...p),run:async(sql,p=[])=>db.prepare(sql).run(...p)};
  const sync=()=>reconcileBlocks(c,'2026-11-25 13:00:00');
  const count=()=>db.prepare('SELECT COUNT(*) AS n FROM block_debits').get().n;
  await sync();await sync();assert.equal(count(),3);
  assert.equal(db.prepare("SELECT status FROM schedule_events WHERE id='future'").get().status,'scheduled');
  assert.equal(db.prepare("SELECT status FROM schedule_events WHERE id='cancelled'").get().status,'cancelled');
  db.exec("UPDATE schedule_events SET status='no_show' WHERE id='split'");await sync();assert.equal(count(),1);
  db.exec("UPDATE schedule_events SET status='scheduled',time='14:00' WHERE id='group'");await sync();assert.equal(count(),0);
  db.exec("UPDATE schedule_events SET status='completed',time='10:00' WHERE id='split'");await sync();assert.equal(count(),2);
  db.exec("DELETE FROM schedule_events WHERE id='split'");await sync();assert.equal(count(),0);
 }finally{db.close();}
});

test('editing a block cannot discard existing confirmed debits',()=>{
 const current={startDate:'2026-11-25',debits:3,firstDebitDate:'2026-11-26',lastDebitDate:'2026-11-28'};
 const draft={name:'8',total:8,initialUsed:2,startDate:'2026-11-25',endDate:'2026-12-25'};
 assert.doesNotThrow(()=>validateBlockEdit(draft,current));
 assert.throws(()=>validateBlockEdit({...draft,total:4},current));
 assert.throws(()=>validateBlockEdit({...draft,startDate:'2026-11-27'},current));
 assert.throws(()=>validateBlockEdit({...draft,endDate:'2026-11-27'},current));
});

test('historical events with no eligible block do not trigger individual debit lookups',async()=>{
 const db=new DatabaseSync(':memory:');
 try{
  db.exec('PRAGMA foreign_keys=ON;'+SCHEMA+SCHEDULE_MIGRATION);
  db.exec("INSERT INTO clients(id,name,created_at,updated_at) VALUES('a','A','x','x');");
  const add=db.prepare("INSERT INTO schedule_events(id,title,kind,date,time,duration,status,created_at,updated_at) VALUES(?,?,'personal','2026-11-25','10:00',60,'completed','x','x')");
  const link=db.prepare("INSERT INTO schedule_participants VALUES(?,'a')");
  for(let i=0;i<500;i++){const id='e'+i;add.run(id,id);link.run(id);}
  let reads=0;
  const c={all:async(sql,p=[])=>{reads++;return db.prepare(sql).all(...p);},run:async(sql,p=[])=>db.prepare(sql).run(...p)};
  await reconcileBlocks(c,'2026-11-26 13:00:00');
  assert.equal(reads,1);assert.equal(db.prepare('SELECT COUNT(*) AS n FROM block_debits').get().n,0);
  db.exec("INSERT INTO training_blocks VALUES('ba','a','8',8,0,'2026-11-25',NULL,'2026-11-25 09:00:00',0)");
  await reconcileBlocks(c,'2026-11-26 13:00:00');
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM block_debits').get().n,8);
  reads=0;await reconcileBlocks(c,'2026-11-26 13:00:00');assert.equal(reads,1);
 }finally{db.close();}
});

test('explicit completion debits immediately on the event date and cancellation reverses it',async()=>{
 const db=new DatabaseSync(':memory:');try{
  db.exec('PRAGMA foreign_keys=ON;'+SCHEMA+SCHEDULE_MIGRATION);
  db.exec("INSERT INTO clients(id,name,created_at,updated_at) VALUES('a','A','x','x'),('b','B','x','x'); INSERT INTO training_blocks VALUES('ba','a','8',8,0,'2026-11-25',NULL,'2026-11-25 09:00:00',0),('bb','b','8',8,0,'2026-11-25',NULL,'2026-11-25 09:00:00',0);");
  db.exec("INSERT INTO schedule_events(id,title,kind,date,time,duration,status,created_at,updated_at) VALUES('s','Split','split','2026-11-25','12:00',60,'scheduled','x','x'),('f','Future','personal','2026-11-26','12:00',60,'completed','x','x'); INSERT INTO schedule_participants VALUES('s','a'),('s','b'),('f','a');");
  const c={all:async(sql,p=[])=>db.prepare(sql).all(...p),run:async(sql,p=[])=>db.prepare(sql).run(...p)};
  const sync=()=>reconcileBlocks(c,'2026-11-25 12:15:00');const count=()=>db.prepare('SELECT COUNT(*) AS n FROM block_debits').get().n;
  await sync();assert.equal(count(),0);db.exec("UPDATE schedule_events SET status='completed' WHERE id='s'");await sync();await sync();assert.equal(count(),2);
  db.exec("UPDATE schedule_events SET status='cancelled' WHERE id='s'");await sync();assert.equal(count(),0);
 }finally{db.close();}
});

test('manual completion mode preserves overdue scheduled sessions and still debits explicit completion',async()=>{
 const db=new DatabaseSync(':memory:');try{db.exec('PRAGMA foreign_keys=ON;'+SCHEMA+SCHEDULE_MIGRATION);
 db.exec("INSERT INTO clients(id,name,created_at,updated_at) VALUES('a','A','x','x'); INSERT INTO training_blocks VALUES('b','a','8',8,0,'2026-11-25',NULL,'2026-11-25 08:00:00',0); INSERT INTO schedule_events(id,title,kind,date,time,duration,status,created_at,updated_at) VALUES('e','E','personal','2026-11-25','10:00',60,'scheduled','x','x'); INSERT INTO schedule_participants VALUES('e','a');");
 const c={all:async(sql,p=[])=>db.prepare(sql).all(...p),run:async(sql,p=[])=>db.prepare(sql).run(...p)};
 await reconcileBlocks(c,'2026-11-25 12:00:00',false);assert.equal(db.prepare("SELECT status FROM schedule_events").get().status,'scheduled');assert.equal(db.prepare('SELECT COUNT(*) AS n FROM block_debits').get().n,0);
 db.exec("UPDATE schedule_events SET status='completed'");await reconcileBlocks(c,'2026-11-25 12:00:00',false);assert.equal(db.prepare('SELECT COUNT(*) AS n FROM block_debits').get().n,1);
 db.exec("UPDATE schedule_events SET status='scheduled'");await reconcileBlocks(c,'2026-11-25 12:00:00',true);assert.equal(db.prepare("SELECT status FROM schedule_events").get().status,'completed');assert.equal(db.prepare('SELECT COUNT(*) AS n FROM block_debits').get().n,1);
 }finally{db.close();}
});

test('overnight training auto-completes after midnight and debits only once',async()=>{
 const db=new DatabaseSync(':memory:');try{db.exec('PRAGMA foreign_keys=ON;'+SCHEMA+SCHEDULE_MIGRATION);
 db.exec("INSERT INTO clients(id,name,created_at,updated_at) VALUES('a','A','x','x'); INSERT INTO training_blocks VALUES('b','a','8',8,0,'2026-11-25','2026-11-25','2026-11-25 08:00:00',0); INSERT INTO schedule_events(id,title,kind,date,time,duration,status,created_at,updated_at) VALUES('e','Night','personal','2026-11-25','23:30',90,'scheduled','x','x'); INSERT INTO schedule_participants VALUES('e','a');");
 const c={all:async(sql,p=[])=>db.prepare(sql).all(...p),run:async(sql,p=[])=>db.prepare(sql).run(...p)};
 await reconcileBlocks(c,'2026-11-26 00:30:00');assert.equal(db.prepare('SELECT status FROM schedule_events').get().status,'scheduled');assert.equal(db.prepare('SELECT COUNT(*) AS n FROM block_debits').get().n,0);
 await reconcileBlocks(c,'2026-11-26 01:00:00');await reconcileBlocks(c,'2026-11-26 01:01:00');assert.equal(db.prepare('SELECT status FROM schedule_events').get().status,'completed');assert.equal(db.prepare('SELECT COUNT(*) AS n FROM block_debits').get().n,1);
 db.exec("UPDATE schedule_events SET status='cancelled'");await reconcileBlocks(c,'2026-11-26 01:02:00');assert.equal(db.prepare('SELECT COUNT(*) AS n FROM block_debits').get().n,0);
 }finally{db.close();}
});
