import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {performance} from 'node:perf_hooks';
import {mkdtempSync,openSync,writeSync,closeSync,createReadStream,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {archiveLines} from '../src/utils/archiveLines.ts';
import {restoreArchive} from '../src/db/archiveRestore.ts';
import {archiveBatches} from '../src/db/archiveSource.ts';
import {writeArchive,readArchive} from '../src/utils/archiveFraming.ts';
import {archiveCrypto} from './fixtures/archiveCrypto.mjs';
import {TABLE_ORDER} from '../src/utils/backup.ts';
import {SCHEMA} from '../src/db/schema.ts';
import {SCHEDULE_MIGRATION} from '../src/db/scheduleSchema.ts';
import {journalScope,JOURNAL_PAGE_SIZE} from '../src/db/journalScope.ts';
import {CLIENT_DELETE_SQL} from '../src/db/clientDeletion.ts';
import {snapshot} from '../src/db/backupEngine.ts';
import {parseBackup,MAX_BACKUP_LENGTH} from '../src/utils/backup.ts';
import {trainerAnalytics} from '../src/utils/trainerAnalytics.ts';

// Deterministic disposable data. Never touches the application database.
test('full-size synthetic SQLite workload: journal, calendar, analytics, backup and deletion',async t=>{
 const db=new DatabaseSync(':memory:');
 const stamp='2026-01-01T00:00:00.000Z';
 const client=c=>'c'+String(c).padStart(3,'0');
 const session=(c,w)=>client(c)+'-s'+String(w).padStart(3,'0');
 const date=w=>'2026-'+String(1+Math.floor(w/28)).padStart(2,'0')+'-'+String(1+w%28).padStart(2,'0');
 function timed(label,fn){const start=performance.now();const result=fn();t.diagnostic(label+': '+(performance.now()-start).toFixed(2)+' ms');return result;}
 function count(table){return db.prepare('SELECT COUNT(*) AS n FROM '+table).get().n;}
 try{
  db.exec('PRAGMA foreign_keys=ON;'+SCHEMA+SCHEDULE_MIGRATION);
  timed('seed 100 clients, 10000 sessions, 50000 exercises, 250000 sets and 10000 calendar events',()=>{
   const c=db.prepare('INSERT INTO clients(id,name,training_format,created_at,updated_at) VALUES(?,?,?,?,?)');
   const s=db.prepare('INSERT INTO journal_sessions(id,client_id,date,title,fingerprint,created_at) VALUES(?,?,?,?,?,?)');
   const e=db.prepare("INSERT INTO journal_exercises(id,session_id,position,raw,name,sets,ambiguous,load_unit) VALUES(?,?,?,?,?,5,0,'kg')");
   const j=db.prepare('INSERT INTO journal_sets(exercise_id,position,load,reps) VALUES(?,?,?,?)');
   const ev=db.prepare("INSERT INTO schedule_events(id,title,kind,date,time,duration,status,created_at,updated_at) VALUES(?,?,'personal',?,'10:00',60,'completed',?,?)");
   const p=db.prepare('INSERT INTO schedule_participants(event_id,client_id) VALUES(?,?)');
   db.exec('BEGIN');
   try{
    for(let i=0;i<100;i++){
     const id=client(i);c.run(id,'Synthetic '+i,i%2?'online':'offline',stamp,stamp);
     for(let w=0;w<100;w++){
      const sid=session(i,w),day=date(w);
      s.run(sid,id,day,'Synthetic session',sid,stamp);
      ev.run(sid,'Synthetic event',day,stamp,stamp);p.run(sid,id);
      for(let k=0;k<5;k++){
       const eid=sid+'-e'+k;e.run(eid,sid,k,'Synthetic exercise','Exercise '+k);
       for(let n=0;n<5;n++)j.run(eid,n,50+2*n,10);
      }
     }
    }
    db.exec('COMMIT');
   }catch(error){db.exec('ROLLBACK');throw error;}
  });
  assert.deepEqual(['clients','journal_sessions','journal_exercises','journal_sets','schedule_events','schedule_participants'].map(count),[100,10000,50000,250000,10000,10000]);
  // Exercise the actual journal scoping and all three read shapes, not a legacy workouts query.
  const seen=new Set();
  timed('all five pages of one client',()=>{
   for(let page=0;page<5;page++){
    const {prefix,where,args}=journalScope({clientId:client(0),page});
    const sessions=db.prepare(prefix+'SELECT s.id,s.client_id FROM journal_sessions s'+where+' ORDER BY s.date DESC,s.created_at DESC,s.id').all(...args);
    const exercises=db.prepare(prefix+'SELECT e.id,e.session_id FROM journal_exercises e JOIN journal_sessions s ON s.id=e.session_id'+where+' ORDER BY e.position').all(...args);
    const sets=db.prepare(prefix+'SELECT j.exercise_id,j.load,j.reps FROM journal_sets j JOIN journal_exercises e ON e.id=j.exercise_id JOIN journal_sessions s ON s.id=e.session_id'+where+' ORDER BY j.position').all(...args);
    assert.equal(sessions.length,page===4?20:21);
    assert.equal(exercises.length,sessions.length*5);
    assert.equal(sets.length,exercises.length*5);
    const ids=new Set(sessions.map(x=>x.id)),exerciseIds=new Set(exercises.map(x=>x.id));
    assert.ok(exercises.every(x=>ids.has(x.session_id)));
    assert.ok(sets.every(x=>exerciseIds.has(x.exercise_id)));
    for(const row of sessions.slice(0,JOURNAL_PAGE_SIZE)){
     assert.equal(row.client_id,client(0));assert.ok(!seen.has(row.id));seen.add(row.id);
    }
   }
  });
  assert.equal(seen.size,100);
  const filtered=journalScope({clientId:client(0),from:'2026-02-01',to:'2026-02-28'});
  assert.equal(db.prepare(filtered.prefix+'SELECT COUNT(*) AS n FROM journal_sessions s'+filtered.where).get(...filtered.args).n,28);
  const volume=timed('aggregate all 250000 detailed sets',()=>db.prepare('SELECT COUNT(*) AS n,SUM(load*reps) AS volume FROM journal_sets').get());
  assert.equal(volume.n,250000);assert.equal(volume.volume,135000000);
  timed('calendar and actual trainer analytics',()=>{
   const clients=db.prepare('SELECT archived,training_format AS trainingFormat FROM clients').all();
   const events=db.prepare('SELECT e.kind,e.status,e.date,e.duration,p.client_id FROM schedule_events e JOIN schedule_participants p ON p.event_id=e.id ORDER BY e.date,e.time').all().map(r=>({...r,clientIds:[r.client_id]}));
   const a=trainerAnalytics(events,clients,'2026-01-01','2026-04-30');
   assert.equal(a.active,100);assert.equal(a.online,50);assert.equal(a.completed,10000);assert.equal(a.minutes,600000);assert.equal(a.served,100);
  });
  assert.deepEqual(timed('foreign key check',()=>db.prepare('PRAGMA foreign_key_check').all()),[]);
  // Existing export policy deliberately rejects oversized workspaces. Record the limitation,
  // do not silently lift limits or report a successful backup.
  const backupStart=performance.now();
  const backup=await snapshot({all:async(sql,params=[])=>db.prepare(sql).all(...params),run:async(sql,params=[])=>db.prepare(sql).run(...params)});
  const raw=JSON.stringify(backup);
  t.diagnostic('backup snapshot and JSON: '+(performance.now()-backupStart).toFixed(2)+' ms; '+raw.length+' characters; limit '+MAX_BACKUP_LENGTH);
  assert.throws(()=>parseBackup(raw),/размер|слишком много записей/);
  // Exercise encrypted archive framing at full scale using a disposable ciphertext-only file.
  const dir=mkdtempSync(join(tmpdir(),'trainote-archive-')),file=join(dir,'archive');
  const crypto=archiveCrypto(),archiveStart=performance.now();
  try{
   const fd=openSync(file,'wx',0o600);
   let written;
   try{written=await writeArchive('a'.repeat(32),archiveBatches({all:async(sql,params=[])=>db.prepare(sql).all(...params),run:async()=>{throw Error('read only');}}),crypto,async line=>{writeSync(fd,line+'\n');});}finally{closeSync(fd);}
   const target=new DatabaseSync(':memory:');
   target.exec('PRAGMA foreign_keys=ON;'+SCHEMA+SCHEDULE_MIGRATION);
   const conn={all:async(sql,params=[])=>target.prepare(sql).all(...params),run:async(sql,params=[])=>target.prepare(sql).run(...params)};
   const transaction=async work=>{target.exec('BEGIN');try{const result=await work(conn);target.exec('COMMIT');return result;}catch(error){target.exec('ROLLBACK');throw error;}};
   const stream=createReadStream(file);
   try{
    const received=await restoreArchive(transaction,archiveLines(stream),crypto,'empty');
    assert.deepEqual(received,written);
    for(const [i,table] of TABLE_ORDER.entries()){
     assert.equal(received.counts[i],count(table));
     assert.equal(target.prepare('SELECT COUNT(*) AS n FROM '+table).get().n,count(table));
    }
    assert.equal(target.prepare('SELECT SUM(load*reps) AS volume FROM journal_sets').get().volume,135000000);
    assert.deepEqual(target.prepare('PRAGMA foreign_key_check').all(),[]);
    t.diagnostic('encrypted archive write and transactional restore: '+(performance.now()-archiveStart).toFixed(2)+' ms; '+received.frames+' frames; '+received.bytes+' plaintext bytes');
   }finally{stream.destroy();target.close();}
  }finally{rmSync(dir,{recursive:true,force:true});}
  timed('delete one client transaction',()=>{
   db.exec('BEGIN');
   try{
    for(const sql of CLIENT_DELETE_SQL)db.prepare(sql).run(...(sql.includes('<> ?')?[client(0),client(0)]:[client(0)]));
    db.exec('COMMIT');
   }catch(error){db.exec('ROLLBACK');throw error;}
  });
  assert.deepEqual(['clients','journal_sessions','journal_exercises','journal_sets','schedule_events','schedule_participants'].map(count),[99,9900,49500,247500,9900,9900]);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM journal_sessions WHERE client_id=?').get(client(1)).n,100);
  assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);
 }finally{db.close();}
});
