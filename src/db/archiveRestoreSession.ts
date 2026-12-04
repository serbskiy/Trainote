// Preview and restore are tied to the exact encrypted input, not just its row counts.
// The caller supplies fresh line iterators and a runtime scope/maintenance guard.
import {readArchive,MAX_ARCHIVE_LINE,type ArchiveCrypto} from '../utils/archiveFraming.ts';
import {restoreArchive,type ArchiveTransaction} from './archiveRestore.ts';
import type {BackupConnection} from './backupEngine.ts';
type Digest=(value:string)=>Promise<string>;
type Summary=Awaited<ReturnType<typeof readArchive>>;
type Open=()=>AsyncIterable<string>;
const domain='trainote-archive-preview-v1:';
function binding(open:Open,digest:Digest,guard:()=>void){
 let fingerprint='0'.repeat(64),complete=false;
 async function* lines(){
  guard();
  for await(const line of open()){
   guard();
   if(line.length>MAX_ARCHIVE_LINE)throw Error('Archive line too large');
   fingerprint=await digest(domain+fingerprint+':'+line);
   if(!/^[0-9a-f]{64}$/.test(fingerprint))throw Error('Invalid archive digest');
   guard();yield line;
  }
  guard();complete=true;
 }
 return {lines,fingerprint(){if(!complete)throw Error('Incomplete archive binding');return fingerprint;}};
}
function guardedConnection(db:BackupConnection,guard:()=>void):BackupConnection{
 return {async all<T>(sql:string,params:(string|number|null)[]=[]){guard();const result=await db.all<T>(sql,params);guard();return result;},async run(sql,params=[]){guard();const result=await db.run(sql,params);guard();return result;}};
}
export function createArchiveRestoreSession(open:Open,crypto:ArchiveCrypto,digest:Digest,guard:()=>void){
 let proof:string|null=null,running=false,consumed=false;
 let summary:Summary|null=null;
 async function exclusive<T>(work:()=>Promise<T>){
  if(running||consumed)throw Error('Archive session unavailable');
  running=true;try{guard();return await work();}finally{running=false;}
 }
 return {
  preview(){return exclusive(async()=>{
   proof=null;summary=null;
   const source=binding(open,digest,guard);
   const result=await readArchive(source.lines(),crypto,async()=>{guard();});
   guard();proof=source.fingerprint();summary=result;
   // Only authentication and counts are established; semantic validation follows at restore.
   return {...result,counts:[...result.counts]};
  });},
  restore(transaction:ArchiveTransaction,mode:'replace'|'empty'){
   return exclusive(async()=>{
    if(!proof||!summary)throw Error('Preview the archive before restoring');
    consumed=true;
    const expected=proof,source=binding(open,digest,guard);
    const checked:ArchiveTransaction=work=>transaction(async db=>{
     const result=await work(guardedConnection(db,guard));
     guard();
     if(source.fingerprint()!==expected)throw Error('Archive changed after preview');
     return result;
    });
    return restoreArchive(checked,source.lines(),crypto,mode);
   });
  },
 };
}
