import {MAX_ENCRYPTED_BYTES} from '../utils/backupEnvelope.ts';
import {TABLE_ORDER,BACKUP_TABLES,MAX_BACKUP_ROWS,MAX_BACKUP_LENGTH,columns,parseBackup,type Backup,type BackupRow} from '../utils/backup.ts';
type Param=string|number|null;
export type BackupConnection={all:<T>(sql:string,params?:Param[])=>Promise<T[]>;run:(sql:string,params?:Param[])=>Promise<unknown>};
// Both methods are called inside a transaction by the platform adapter.
export async function snapshot(db:BackupConnection):Promise<Backup>{
 const tables={} as Backup['tables'];
 // SQLite adapters may return rows with a null prototype (Node's SQLite does).
 // Normalize to plain JSON records without changing column values.
 for(const table of TABLE_ORDER){
  const rows=await db.all<BackupRow>('SELECT '+columns(table).join(',')+' FROM '+table);
  tables[table]=rows.map(row=>({...row}));
 }
 return {format:'trainote-backup',version:8,createdAt:new Date().toISOString(),tables};
}
export async function replaceFromBackup(db:BackupConnection,input:Backup){
 const backup=parseBackup(JSON.stringify(input));
 for(const table of [...TABLE_ORDER].reverse())await db.run('DELETE FROM '+table);
 for(const table of TABLE_ORDER){
  const cols=columns(table);
  const sql='INSERT INTO '+table+' ('+cols.join(',')+') VALUES ('+cols.map(()=>'?').join(',')+')';
  for(const row of backup.tables[table])await db.run(sql,cols.map(k=>row[k]));
 }
 // Legacy workouts have already been copied in the exported schedule. Never replay them.
 await db.run("INSERT OR IGNORE INTO schedule_migrations(id) VALUES('events-v1')");
 const bad=await db.all<unknown>('PRAGMA foreign_key_check');
 if(bad.length)throw Error('Связи между данными повреждены. Восстановление отменено.');
}

// Explicit transfer is allowed only into an entirely empty workspace, checked
// inside the same transaction as the import. Never combine independent owners.
export async function transferIntoEmptyWorkspace(db:BackupConnection,input:Backup){
 const backup=parseBackup(JSON.stringify(input));
 for(const table of TABLE_ORDER){const rows=await db.all<{present:number}>('SELECT 1 AS present FROM '+table+' LIMIT 1');if(rows.length)throw Error('Рабочее пространство не пустое. Перенос отменён, данные не изменены.');}
 await replaceFromBackup(db,backup);
}

/** Transactional, bounded export for the existing v8 format. No data or limits are silently dropped. */
export async function exportSnapshot(db:BackupConnection):Promise<string>{
 // Count and lower-bound text bytes without transferring any personal records to JS.
 let rows=0,textBytes=0;
 for(const table of TABLE_ORDER){
  const fields=BACKUP_TABLES[table].split(' ').filter(x=>x.split(':')[1].startsWith('s')).map(x=>x.split(':')[0]);
  const bytes=fields.map(k=>'COALESCE(length(CAST('+k+' AS BLOB)),0)').join('+')||'0';
  const [meta]=await db.all<{n:number;bytes:number}>('SELECT COUNT(*) AS n,COALESCE(SUM('+bytes+'),0) AS bytes FROM '+table);
  rows+=meta.n;textBytes+=meta.bytes;
  if(rows>MAX_BACKUP_ROWS)throw Error('Полная резервная копия превышает лимит записей. Данные сохранены; необходим новый формат архивирования.');
  if(textBytes>MAX_ENCRYPTED_BYTES)throw Error('Полная резервная копия превышает допустимый размер. Данные сохранены.');
 }
 const encoder=new TextEncoder(),chunks:string[]=[];
 let chars=0,bytes=0;
 function append(part:string){
  chars+=part.length;bytes+=encoder.encode(part).length;
  if(chars>MAX_BACKUP_LENGTH||bytes>MAX_ENCRYPTED_BYTES)throw Error('Полная резервная копия превышает допустимый размер. Данные сохранены.');
  chunks.push(part);
 }
 append('{"format":"trainote-backup","version":8,"createdAt":'+JSON.stringify(new Date().toISOString())+',"tables":{');
 let firstTable=true;
 for(const table of TABLE_ORDER){
  append((firstTable?'':',')+JSON.stringify(table)+':[');firstTable=false;
  let firstRow=true,offset=0;
  for(;;){
   const page=await db.all<BackupRow>('SELECT '+columns(table).join(',')+' FROM '+table+' ORDER BY rowid LIMIT ? OFFSET ?',[256,offset]);
   for(const row of page){append((firstRow?'':',')+JSON.stringify({...row}));firstRow=false;}
   offset+=page.length;
   if(page.length<256)break;
  }
  append(']');
 }
 append('}}');
 const raw=chunks.join('');
 parseBackup(raw); // Never export a file rejected by the current restore contract.
 return raw;
}
