import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {SCHEMA} from '../src/db/schema.ts';
import {SCHEDULE_MIGRATION} from '../src/db/scheduleSchema.ts';
import {snapshot} from '../src/db/backupEngine.ts';
import {archiveBatches} from '../src/db/archiveSource.ts';
import {writeArchive,MAX_ARCHIVE_LINE} from '../src/utils/archiveFraming.ts';
import {restoreArchive} from '../src/db/archiveRestore.ts';
import {archiveLines} from '../src/utils/archiveLines.ts';
import {archiveCrypto} from './fixtures/archiveCrypto.mjs';
const id='a'.repeat(32);
async function* iterable(items){yield*items;}
function fixture(){
 const db=new DatabaseSync(':memory:');
 db.exec('PRAGMA foreign_keys=ON;'+SCHEMA+SCHEDULE_MIGRATION);
 const conn={all:async(sql,p=[])=>db.prepare(sql).all(...p),run:async(sql,p=[])=>db.prepare(sql).run(...p)};
 const transaction=async work=>{db.exec('BEGIN');try{const result=await work(conn);db.exec('COMMIT');return result;}catch(e){db.exec('ROLLBACK');throw e;}};
 return {db,conn,transaction};
}
function seed(db){
 db.exec("INSERT INTO clients(id,name,created_at,updated_at) VALUES('a','А','x','x'),('b','Б','x','x'); INSERT INTO schedule_events VALUES('e','Тренировка','personal','2026-11-25','10:00',60,NULL,'completed','x','x'); INSERT INTO schedule_participants VALUES('e','a'); INSERT INTO training_blocks VALUES('b1','a','Блок',8,1,'2026-11-25',NULL,'2026-11-25 09:00:00',0); INSERT INTO block_debits VALUES('e','a','b1'); INSERT INTO journal_sessions VALUES('j','a','2026-11-25','Тест','fp','x'); INSERT INTO journal_exercises(id,session_id,position,raw,name,sets,ambiguous,load_unit) VALUES('x','j',0,'жим','жим',2,0,'kg'); INSERT INTO journal_sets VALUES('x',0,60,10),('x',1,70,8);");
}
async function archive(conn,crypto){
 const lines=[];await writeArchive(id,archiveBatches(conn),crypto,async l=>{lines.push(l);});return lines;
}
test('archive restore round trip preserves all tables and empty transfer refuses existing workspace',async()=>{
 const a=fixture(),b=fixture(),crypto=archiveCrypto();
 try{
  seed(a.db);
  const lines=await archive(a.conn,crypto);
  await restoreArchive(b.transaction,iterable(lines),crypto,'empty');
  assert.deepEqual((await snapshot(b.conn)).tables,(await snapshot(a.conn)).tables);
  await assert.rejects(()=>restoreArchive(b.transaction,iterable(lines),crypto,'empty'),/not empty/);
  b.db.exec("UPDATE clients SET name='Changed'");
  await restoreArchive(b.transaction,iterable(lines),crypto,'replace');
  assert.deepEqual((await snapshot(b.conn)).tables,(await snapshot(a.conn)).tables);
 }finally{a.db.close();b.db.close();}
});
test('truncated archive and wrong key roll back the entire replacement',async()=>{
 const a=fixture(),b=fixture(),crypto=archiveCrypto();
 try{
  seed(a.db);b.db.exec("INSERT INTO clients(id,name,created_at,updated_at) VALUES('old','Original','x','x')");
  const before=(await snapshot(b.conn)).tables,lines=await archive(a.conn,crypto);
  for(const [input,key] of [[lines.slice(0,-1),crypto],[lines,archiveCrypto()]]){
   await assert.rejects(()=>restoreArchive(b.transaction,iterable(input),key,'replace'));
   assert.deepEqual((await snapshot(b.conn)).tables,before);
  }
 }finally{a.db.close();b.db.close();}
});
test('authenticated but semantically invalid archive rolls back replacement',async()=>{
 const a=fixture(),b=fixture(),crypto=archiveCrypto();
 try{
  seed(a.db);b.db.exec("INSERT INTO clients(id,name,created_at,updated_at) VALUES('old','Original','x','x')");
  const before=(await snapshot(b.conn)).tables;
  for(const [change,fix,reason] of [
   ["UPDATE journal_sets SET position=3 WHERE position=1","UPDATE journal_sets SET position=1 WHERE position=3",/set sequence/],
   ["UPDATE block_debits SET client_id='b'","UPDATE block_debits SET client_id='a'",/debit owner/],
   ["UPDATE schedule_events SET kind='split'","UPDATE schedule_events SET kind='personal'",/schedule event/],
   ["UPDATE training_blocks SET total=1","UPDATE training_blocks SET total=8",/block capacity/],
   ["UPDATE journal_exercises SET catalog_id=' '","UPDATE journal_exercises SET catalog_id=NULL",/catalog ID/],
  ]){
   a.db.exec(change);const lines=await archive(a.conn,crypto);
   await assert.rejects(()=>restoreArchive(b.transaction,iterable(lines),crypto,'replace'),reason);
   assert.deepEqual((await snapshot(b.conn)).tables,before);a.db.exec(fix);
  }
 }finally{a.db.close();b.db.close();}
});
test('restore requires foreign keys and rolls back a storage error',async()=>{
 const a=fixture(),b=fixture(),crypto=archiveCrypto();
 try{
  seed(a.db);b.db.exec("INSERT INTO clients(id,name,created_at,updated_at) VALUES('old','Original','x','x')");
  const before=(await snapshot(b.conn)).tables,lines=await archive(a.conn,crypto);
  b.db.exec('PRAGMA foreign_keys=OFF');
  await assert.rejects(()=>restoreArchive(b.transaction,iterable(lines),crypto,'replace'),/Foreign keys required/);
  b.db.exec('PRAGMA foreign_keys=ON');
  const fail=work=>b.transaction(db=>work({...db,run:async(sql,p)=>{if(sql.startsWith('INSERT INTO journal_sets'))throw Error('disk full');return db.run(sql,p);}}));
  await assert.rejects(()=>restoreArchive(fail,iterable(lines),crypto,'replace'),/disk full/);
  assert.deepEqual((await snapshot(b.conn)).tables,before);
 }finally{a.db.close();b.db.close();}
});
test('bounded archive reader handles split lines and rejects oversized or unterminated input',async()=>{
 const enc=new TextEncoder(),collect=async parts=>{const out=[];for await(const line of archiveLines(iterable(parts)))out.push(line);return out;};
 assert.deepEqual(await collect([enc.encode('abc\nxy'),enc.encode('z\n')]),['abc','xyz']);
 await assert.rejects(()=>collect([enc.encode('abc')]),/Incomplete/);
 await assert.rejects(()=>collect([enc.encode('\n')]),/Empty/);
 await assert.rejects(()=>collect([enc.encode('é\n')]),/Invalid/);
 await assert.rejects(()=>collect([enc.encode('x'.repeat(MAX_ARCHIVE_LINE+1))]),/Invalid/);
});
