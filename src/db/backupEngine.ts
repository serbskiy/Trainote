import {TABLE_ORDER,columns,parseBackup,type Backup,type BackupRow} from '../utils/backup.ts';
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
 return {format:'trainote-backup',version:5,createdAt:new Date().toISOString(),tables};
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
