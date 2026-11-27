import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {randomBytes} from 'node:crypto';
import {SCHEMA} from '../src/db/schema.ts';
import {SCHEDULE_MIGRATION} from '../src/db/scheduleSchema.ts';
import {archiveBatches} from '../src/db/archiveSource.ts';
import {writeArchive,readArchive} from '../src/utils/archiveFraming.ts';
import {snapshot} from '../src/db/backupEngine.ts';
import {TABLE_ORDER} from '../src/utils/backup.ts';
import {archiveCrypto} from './fixtures/archiveCrypto.mjs';
const id='a'.repeat(32);
async function* iterable(items){yield*items;}
function fixture(){
 const db=new DatabaseSync(':memory:');
 db.exec('PRAGMA foreign_keys=ON;'+SCHEMA+SCHEDULE_MIGRATION);
 const add=db.prepare("INSERT INTO clients(id,name,notes,created_at,updated_at) VALUES(?,?,?,'x','x')");
 for(let i=0;i<600;i++)add.run('c'+i,'Клиент '+i,'Тренировка 🏋️');
 const conn={all:async(sql,p=[])=>db.prepare(sql).all(...p),run:async(sql,p=[])=>db.prepare(sql).run(...p)};
 return {db,conn};
}
test('archive streams actual database rows in bounded pages and authenticates footer',async()=>{
 const {db,conn}=fixture(),crypto=archiveCrypto(),lines=[],rows=Object.fromEntries(TABLE_ORDER.map(t=>[t,[]]));
 try{
  const output=await writeArchive(id,archiveBatches(conn),crypto,async line=>{lines.push(line);});
  assert.ok(output.frames>3);assert.ok(lines.every(line=>!line.includes('Клиент')));
  const restored=await readArchive(iterable(lines),crypto,async batch=>{rows[batch.table].push(...batch.rows);});
  assert.deepEqual(restored,output);assert.deepEqual(rows,(await snapshot(conn)).tables);
 }finally{db.close();}
});
test('archive rejects truncation, reordering, duplication, cross-archive substitution, wrong key and tampering',async()=>{
 const {db,conn}=fixture(),crypto=archiveCrypto(),lines=[];
 try{
  await writeArchive(id,archiveBatches(conn),crypto,async line=>{lines.push(line);});
  const other=[];await writeArchive('b'.repeat(32),archiveBatches(conn),crypto,async line=>{other.push(line);});
  const changed=JSON.parse(lines[1]);const bytes=Buffer.from(changed.combined,'base64');bytes[15]^=1;changed.combined=bytes.toString('base64');
  const cases=[lines.slice(0,-1),[lines[0],lines[2],lines[1],...lines.slice(3)],[lines[0],lines[1],lines[1],...lines.slice(2)],[lines[0],other[1],...lines.slice(2)],[lines[0],JSON.stringify(changed),...lines.slice(2)],[...lines,lines[1]],[]];
  for(const bad of cases)await assert.rejects(()=>readArchive(iterable(bad),crypto,async()=>{}));
  await assert.rejects(()=>readArchive(iterable(lines),archiveCrypto(randomBytes(32)),async()=>{}));
 }finally{db.close();}
});
test('oversized source row is refused before selecting it and writer never emits a footer on failure',async()=>{
 const {db,conn}=fixture(),lines=[];
 try{
  db.prepare("UPDATE clients SET notes=? WHERE id='c0'").run('x'.repeat(70*1024));
  await assert.rejects(()=>writeArchive(id,archiveBatches(conn),archiveCrypto(),async line=>{lines.push(line);}),/row limits/);
  assert.equal(lines.length,1);
 }finally{db.close();}
});
test('archive rejects unsupported schema, wrong column types and malformed frame',async()=>{
 const crypto=archiveCrypto();
 for(const bad of [{table:'unknown',rows:[{}]},{table:'clients',rows:[{}]},{table:'clients',rows:[]}]){
  await assert.rejects(()=>writeArchive(id,iterable([bad]),crypto,async()=>{}));
 }
 await assert.rejects(()=>readArchive(iterable([JSON.stringify({format:'trainote-archive-v1',id}),JSON.stringify({kind:'rows',combined:'!'.repeat(40)})]),crypto,async()=>{}));
});
