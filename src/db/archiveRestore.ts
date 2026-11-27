// Candidate only. No UI calls this module. The platform adapter must provide an
// exclusive transaction, rollback on any rejection, foreign keys and durable commit.
import {TABLE_ORDER,columns} from '../utils/backup.ts';
import {readArchive,type ArchiveCrypto} from '../utils/archiveFraming.ts';
import {validateArchiveDatabase} from './archiveValidation.ts';
import type {BackupConnection} from './backupEngine.ts';
export type ArchiveTransaction=<T>(work:(db:BackupConnection)=>Promise<T>)=>Promise<T>;
export async function restoreArchive(transaction:ArchiveTransaction,lines:AsyncIterable<string>,crypto:ArchiveCrypto,mode:'replace'|'empty'){
 if(mode!=='replace'&&mode!=='empty')throw Error('Invalid restore mode');
 return transaction(async db=>{
  const [fk]=await db.all<{foreign_keys:number}>('PRAGMA foreign_keys');
  if(fk?.foreign_keys!==1)throw Error('Foreign keys required for archive restore');
  if(mode==='empty'){
   for(const table of TABLE_ORDER)if((await db.all('SELECT 1 FROM '+table+' LIMIT 1')).length)throw Error('Workspace is not empty');
  }else{
   for(const table of [...TABLE_ORDER].reverse())await db.run('DELETE FROM '+table);
  }
  const result=await readArchive(lines,crypto,async batch=>{
   const cols=columns(batch.table);
   // Bind values only. Table and column names originate from the trusted schema.
   // 50 rows keeps the parameter count below 999 on older SQLite builds.
   for(let i=0;i<batch.rows.length;i+=50){
    const page=batch.rows.slice(i,i+50);
    const placeholder='('+cols.map(()=>'?').join(',')+')';
    await db.run('INSERT INTO '+batch.table+' ('+cols.join(',')+') VALUES '+page.map(()=>placeholder).join(','),page.flatMap(row=>cols.map(k=>row[k])));
   }
  });
  await validateArchiveDatabase(db);
  await db.run("INSERT OR IGNORE INTO schedule_migrations(id) VALUES('events-v1')");
  return result;
 });
}
