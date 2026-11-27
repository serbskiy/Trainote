import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {SCHEMA} from '../src/db/schema.ts';
import {SCHEDULE_MIGRATION} from '../src/db/scheduleSchema.ts';
import {exportSnapshot,snapshot} from '../src/db/backupEngine.ts';
import {parseBackup,MAX_BACKUP_ROWS} from '../src/utils/backup.ts';
import {MAX_ENCRYPTED_BYTES} from '../src/utils/backupEnvelope.ts';
import {createWorkspaceLock,workspaceFileName} from '../src/db/workspace.ts';
import {createColdCleanup} from '../src/auth/coldCleanup.ts';
import {commercialAccess,parseCommercialGrant} from '../src/auth/commercialAccess.ts';
const a='10000000-0000-4000-8000-000000000001',b='10000000-0000-4000-8000-000000000002',issuer='https://example.test';
const record=phase=>JSON.stringify({version:2,owner:a,issuer,receipt:'a'.repeat(64),phase});
test('bounded backup export preserves all rows across pages and Unicode',async()=>{
 const db=new DatabaseSync(':memory:');
 try{
  db.exec('PRAGMA foreign_keys=ON;'+SCHEMA+SCHEDULE_MIGRATION);
  const add=db.prepare("INSERT INTO clients(id,name,notes,created_at,updated_at) VALUES(?,?,?,'x','x')");
  for(let i=0;i<600;i++)add.run('c'+i,'Клиент '+i,'quote " newline\n 🏋️');
  let pages=0;
  const conn={all:async(sql,p=[])=>{if(sql.includes('LIMIT ? OFFSET ?')){pages++;assert.equal(p[0],256);}return db.prepare(sql).all(...p);},run:async(sql,p=[])=>db.prepare(sql).run(...p)};
  const raw=await exportSnapshot(conn);
  assert.deepEqual(parseBackup(raw).tables,(await snapshot(conn)).tables);
  assert.ok(pages>=3);assert.ok(new TextEncoder().encode(raw).length<=MAX_ENCRYPTED_BYTES);
 }finally{db.close();}
});
test('oversized row count and text bytes fail before loading any rows',async()=>{
 for(const meta of [{n:MAX_BACKUP_ROWS+1,bytes:0},{n:1,bytes:MAX_ENCRYPTED_BYTES+1}]){
  let calls=0;
  await assert.rejects(()=>exportSnapshot({all:async sql=>{calls++;assert.match(sql,/SELECT COUNT/);return [meta];},run:async()=>{throw Error('unexpected write');}}),/превышает/);
  assert.equal(calls,1);
 }
});
test('escaped JSON bytes are bounded even when preflight lower bound fits',async()=>{
 const db=new DatabaseSync(':memory:');
 try{
  db.exec('PRAGMA foreign_keys=ON;'+SCHEMA+SCHEDULE_MIGRATION);
  db.prepare("INSERT INTO clients(id,name,notes,created_at,updated_at) VALUES('a','A',?,'x','x')").run('\n'.repeat(10_100_000));
  const conn={all:async(sql,p=[])=>db.prepare(sql).all(...p),run:async(sql,p=[])=>db.prepare(sql).run(...p)};
  await assert.rejects(()=>exportSnapshot(conn),/превышает/);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM clients').get().n,1);
 }finally{db.close();}
});
test('cold cleanup refuses pending receipts, other accounts, other servers and live workspace',async()=>{
 const lock=createWorkspaceLock(),files=[];
 const clean=createColdCleanup(lock,issuer,async file=>{files.push(file);});
 await assert.rejects(()=>clean(record('pending'),a),/not confirmed/);
 await assert.rejects(()=>clean(record('confirmed'),b),/Account changed/);
 await assert.rejects(()=>createColdCleanup(lock,'https://other.test',async()=>{})(record('confirmed'),a),/not confirmed/);
 assert.deepEqual(files,[]);
 lock.select(a);
 await assert.rejects(()=>clean(record('confirmed'),a),/Cold restart/);
 assert.deepEqual(files,[]);
});
test('cold cleanup reserves only the confirmed account and blocks reopening even on failure',async()=>{
 const lock=createWorkspaceLock(),files=[];
 const clean=createColdCleanup(lock,issuer,async file=>{files.push(file);if(files.length===1)throw Error('disk');});
 await assert.rejects(()=>clean(record('confirmed'),null),/disk/);
 assert.throws(()=>lock.select(a),/Restart/);assert.throws(()=>lock.select(null),/Restart/);
 assert.throws(()=>lock.required(),/blocked/);
 assert.throws(()=>lock.reserveColdCleanup(b),/Another/);
 await clean(record('confirmed'),null);
 assert.deepEqual(files,[workspaceFileName(a),workspaceFileName(a)]);
});
test('commercial grants bind access to owner, exact feature and expiration',()=>{
 const grant={owner:a,features:['cloud_sync'],validUntil:1000};
 assert.equal(commercialAccess('cloud_sync',a,grant,999),true);
 assert.equal(commercialAccess('cloud_sync',b,grant,999),false);
 assert.equal(commercialAccess('multi_device',a,grant,999),false);
 assert.equal(commercialAccess('cloud_sync',a,grant,1000),false);
 assert.equal(commercialAccess('cloud_sync',null,grant,1),false);
 assert.equal(commercialAccess('cloud_sync',a,null,1),false);
 for(const bad of [{...grant,features:['unknown']},{...grant,features:['cloud_sync','cloud_sync']},{...grant,validUntil:Infinity},{...grant,owner:'../db'},{...grant,price:100}])assert.throws(()=>parseCommercialGrant(bad));
});
