// Read only within a consistent SQLite transaction. No whole-table materialization.
import {TABLE_ORDER,BACKUP_TABLES,columns,type BackupRow} from '../utils/backup.ts';
import {MAX_FRAME_BYTES,MAX_FRAME_ROWS,MAX_ARCHIVE_ROWS,type ArchiveBatch} from '../utils/archiveFraming.ts';
import type {BackupConnection} from './backupEngine.ts';
const PAGE=64;
const MAX_ROW_TEXT=64*1024;
export async function* archiveBatches(db:BackupConnection):AsyncGenerator<ArchiveBatch>{
 const encoder=new TextEncoder();
 let total=0;
 for(const table of TABLE_ORDER){
  const fields=BACKUP_TABLES[table].split(' ').filter(x=>x.split(':')[1].startsWith('s')).map(x=>x.split(':')[0]);
  const bytes=fields.map(k=>'COALESCE(length(CAST('+k+' AS BLOB)),0)').join('+')||'0';
  const [meta]=await db.all<{n:number;largest:number}>('SELECT COUNT(*) AS n,COALESCE(MAX('+bytes+'),0) AS largest FROM '+table);
  total+=meta.n;
  if(total>MAX_ARCHIVE_ROWS||meta.largest>MAX_ROW_TEXT)throw Error('Archive source exceeds supported row limits');
  let cursor:number|null=null;
  let rows:BackupRow[]=[],size=encoder.encode(JSON.stringify({table,rows:[]})).length;
  for(;;){
   const page: (BackupRow&{archive_rowid:number})[]=await db.all<BackupRow&{archive_rowid:number}>('SELECT rowid AS archive_rowid,'+columns(table).join(',')+' FROM '+table+(cursor===null?'':' WHERE rowid>?')+' ORDER BY rowid LIMIT ?',cursor===null?[PAGE]:[cursor,PAGE]);
   for(const row of page){
    const {archive_rowid,...record}=row;
    if(!Number.isSafeInteger(archive_rowid)||(cursor!==null&&archive_rowid<=cursor))throw Error('Invalid archive cursor');
    cursor=archive_rowid;
    const n=encoder.encode(JSON.stringify(record)).length;
    if(n+128>MAX_FRAME_BYTES)throw Error('Archive row is too large');
    if(rows.length&&(rows.length>=MAX_FRAME_ROWS||size+n+1>MAX_FRAME_BYTES)){
     yield {table,rows};rows=[];size=encoder.encode(JSON.stringify({table,rows:[]})).length;
    }
    rows.push(record);size+=n+1;
   }
   if(page.length<PAGE)break;
  }
  if(rows.length)yield {table,rows};
 }
}
