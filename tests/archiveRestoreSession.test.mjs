import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {SCHEMA} from '../src/db/schema.ts';
import {SCHEDULE_MIGRATION} from '../src/db/scheduleSchema.ts';
import {archiveBatches} from '../src/db/archiveSource.ts';
import {writeArchive} from '../src/utils/archiveFraming.ts';
import {createArchiveRestoreSession} from '../src/db/archiveRestoreSession.ts';
import {dedicatedArchiveTransaction} from '../src/db/archiveTransaction.ts';
import {archiveCrypto} from './fixtures/archiveCrypto.mjs';
const digest=async value=>createHash('sha256').update(value).digest('hex');
async function* iterable(lines){yield*lines;}
function fixture(){
 const db=new DatabaseSync(':memory:');
 db.exec('PRAGMA foreign_keys=ON;'+SCHEMA+SCHEDULE_MIGRATION);
 const conn={all:async(sql,p=[])=>db.prepare(sql).all(...p),run:async(sql,p=[])=>db.prepare(sql).run(...p)};
 const name=()=>db.prepare('SELECT name FROM clients').get()?.name;
 const transaction=async work=>{db.exec('BEGIN');try{const result=await work(conn);db.exec('COMMIT');return result;}catch(e){db.exec('ROLLBACK');throw e;}};
 return {db,conn,name,transaction};
}
async function makeArchive(name,crypto){
 const a=fixture(),lines=[];
 try{
  a.db.prepare("INSERT INTO clients(id,name,created_at,updated_at) VALUES('a',?,'x','x')").run(name);
  await writeArchive('a'.repeat(32),archiveBatches(a.conn),crypto,async l=>{lines.push(l);});return lines;
 }finally{a.db.close();}
}
test('preview binds exact authenticated archive and replacement is single-use',async()=>{
 const target=fixture(),crypto=archiveCrypto();
 try{
  const lines=await makeArchive('New',crypto);
  const session=createArchiveRestoreSession(()=>iterable(lines),crypto,digest,()=>{});
  await assert.rejects(()=>session.restore(target.transaction,'empty'),/Preview/);
  const preview=await session.preview();preview.counts.fill(999);
  await session.restore(target.transaction,'empty');
  assert.equal(target.name(),'New');
  await assert.rejects(()=>session.restore(target.transaction,'replace'),/unavailable/);
 }finally{target.db.close();}
});
test('valid substituted archive with same counts and ID fails preview binding and rolls back',async()=>{
 const target=fixture(),crypto=archiveCrypto();
 try{
  target.db.exec("INSERT INTO clients(id,name,created_at,updated_at) VALUES('old','Old','x','x')");
  let lines=await makeArchive('One',crypto);
  const session=createArchiveRestoreSession(()=>iterable(lines),crypto,digest,()=>{});
  await session.preview();lines=await makeArchive('Two',crypto);
  await assert.rejects(()=>session.restore(target.transaction,'replace'),/changed after preview/);
  assert.equal(target.name(),'Old');
 }finally{target.db.close();}
});
test('scope revocation during archive restore rolls back and leaves original workspace',async()=>{
 const target=fixture(),crypto=archiveCrypto();
 try{
  target.db.exec("INSERT INTO clients(id,name,created_at,updated_at) VALUES('old','Old','x','x')");
  const lines=await makeArchive('New',crypto);
  let revoked=false,restoring=false;
  const hash=async value=>{if(restoring)revoked=true;return digest(value);};
  const session=createArchiveRestoreSession(()=>iterable(lines),crypto,hash,()=>{if(revoked)throw Error('Workspace revoked');});
  await session.preview();restoring=true;
  await assert.rejects(()=>session.restore(target.transaction,'replace'),/Workspace revoked/);
  assert.equal(target.name(),'Old');
 }finally{target.db.close();}
});
test('dedicated transaction enables foreign keys before begin, closes and rolls back on guard failure',async()=>{
 const target=fixture();let closed=0,revoked=false;
 try{
  target.db.exec('PRAGMA foreign_keys=OFF');
  const transaction=dedicatedArchiveTransaction(async()=>({...target.conn,exec:async sql=>target.db.exec(sql),close:async()=>{closed++;}}),()=>{if(revoked)throw Error('Scope lost');});
  await assert.rejects(()=>transaction(async db=>{
   assert.equal((await db.all('PRAGMA foreign_keys'))[0].foreign_keys,1);
   await db.run("INSERT INTO clients(id,name,created_at,updated_at) VALUES('a','New','x','x')");
   revoked=true;
  }),/Scope lost/);
  assert.equal(target.name(),undefined);assert.equal(closed,1);
  revoked=false;
  await transaction(async db=>{await db.run("INSERT INTO clients(id,name,created_at,updated_at) VALUES('a','New','x','x')");});
  assert.equal(target.name(),'New');assert.equal(closed,2);
 }finally{target.db.close();}
});
