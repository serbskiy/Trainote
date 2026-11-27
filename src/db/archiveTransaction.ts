// Dedicated connection, never the shared application connection.
// The guard must attest that the caller has quiesced workspace writers.
import type {BackupConnection} from './backupEngine.ts';
import type {ArchiveTransaction} from './archiveRestore.ts';
export type DedicatedArchiveConnection=BackupConnection&{exec:(sql:string)=>Promise<void>;close:()=>Promise<void>};
export function dedicatedArchiveTransaction(open:()=>Promise<DedicatedArchiveConnection>,guard:()=>void):ArchiveTransaction{
 return async work=>{
  guard();const db=await open();
  let begun=false,committed=false;
  try{
   guard();
   await db.exec('PRAGMA foreign_keys=ON');
   await db.exec('BEGIN IMMEDIATE');begun=true;
   guard();const result=await work(db);
   guard();await db.exec('COMMIT');committed=true;
   return result;
  }catch(error){
   if(begun&&!committed){
    try{await db.exec('ROLLBACK');}catch{throw Error('Archive rollback failed; restart and verify workspace before retry');}
   }
   throw error;
  }finally{
   // A post-commit close error must not be reported as a rolled-back restore.
   try{await db.close();}catch{/* dedicated handle cleanup fallback */}
  }
 };
}
