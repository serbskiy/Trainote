// Staged iOS/Android adapter. Not exposed to UI until native acceptance and review.
// Restore candidate requires a caller-held maintenance lease; no UI wiring yet.
import {Platform} from 'react-native';
import {File,FileMode,Paths} from 'expo-file-system';
import {getDatabase} from './database';
import {archiveBatches} from './archiveSource';
import {validateArchiveDatabase} from './archiveValidation';
import {writeArchive,readArchive} from '../utils/archiveFraming';
import {nativeArchiveCrypto,newArchiveCredentials} from '../utils/archiveCrypto';
import {checkArchiveCancel,readArchiveFile,withArchiveFileWriter,type ArchiveCancel} from '../utils/archiveFileIO';
import type {BackupConnection} from './backupEngine';
import {openDatabaseAsync,type SQLiteDatabase} from 'expo-sqlite';
import {digestStringAsync,CryptoDigestAlgorithm} from 'expo-crypto';
import {workspaceLock,type MaintenanceLease} from './workspace';
import {createArchiveRestoreSession} from './archiveRestoreSession';
import {dedicatedArchiveTransaction} from './archiveTransaction';
import {remindersChanged} from '../utils/reminderChanges';
const nativeOnly=()=>{if(Platform.OS==='web')throw Error('Native archive adapter unavailable on web');};
function adapter(tx:SQLiteDatabase):BackupConnection{
 return {all:<T>(sql:string,params:(string|number|null)[]=[])=>tx.getAllAsync<T>(sql,params),run:(sql,params=[])=>tx.runAsync(sql,params)};
}
// Caller must confirm the separately saved key before invoking the single-use export.
export async function prepareNativeArchive(){
 nativeOnly();
 const credentials=await newArchiveCredentials();
 let used=false;
 return {...credentials,async exportFile(cancel?:ArchiveCancel,assertAccess:()=>void=()=>{}){
  if(used)throw Error('Archive credentials already used');used=true;
  const guard=()=>{checkArchiveCancel(cancel);assertAccess();};
  guard();
  const crypto=await nativeArchiveCrypto(credentials.recoveryKey);
  guard();
  const db=await getDatabase();
  guard();
  const file=new File(Paths.cache,'trainote-'+credentials.id+'.archive');
  let created=false;
  try{
   file.create({overwrite:false});created=true;
   await db.withExclusiveTransactionAsync(async tx=>{
    const base=adapter(tx);
    const conn:BackupConnection={all:async<T>(sql:string,params:(string|number|null)[]=[])=>{guard();const value=await base.all<T>(sql,params);guard();return value;},run:async(sql,params=[])=>{guard();const value=await base.run(sql,params);guard();return value;}};
    await validateArchiveDatabase(conn);
    await withArchiveFileWriter(()=>file.open(FileMode.WriteOnly),write=>writeArchive(credentials.id,archiveBatches(conn),crypto,async line=>{guard();await write(line);guard();}),cancel);
   });
   guard();
   // Only completed ciphertext file is returned. Caller must remove it after sharing.
   return file;
  }catch(error){
   if(created)try{if(file.exists)file.delete();}catch{/* cache cleanup fallback */}
   throw error;
  }
 }};
}
// Authentication/count preview only: does not establish database semantic validity.
export async function inspectNativeArchive(file:File,recoveryKey:string,cancel?:ArchiveCancel){
 nativeOnly();
 const crypto=await nativeArchiveCrypto(recoveryKey);
 const result=await readArchive(readArchiveFile(()=>file.open(FileMode.ReadOnly),cancel),crypto,async()=>{checkArchiveCancel(cancel);});
 checkArchiveCancel(cancel);
 return result;
}

// The maintenance guard MUST reject on logout, account change, pending deletion,
// cancellation or loss of exclusive application-level writer ownership.
// No live caller is registered until that lifecycle is implemented and accepted.
export async function prepareNativeRestore(file:File,recoveryKey:string,lease:MaintenanceLease,assertMaintenance:()=>void,cancel?:ArchiveCancel){
 nativeOnly();assertMaintenance();
 const scope=workspaceLock.assertColdMaintenance(lease);
 const guard=()=>{checkArchiveCancel(cancel);assertMaintenance();if(workspaceLock.assertColdMaintenance(lease)!==scope)throw Error('Workspace changed');};
 guard();
 const crypto=await nativeArchiveCrypto(recoveryKey);
 guard();
 const session=createArchiveRestoreSession(()=>readArchiveFile(()=>file.open(FileMode.ReadOnly),cancel),crypto,value=>digestStringAsync(CryptoDigestAlgorithm.SHA256,value),guard);
 const transaction=dedicatedArchiveTransaction(async()=>{
  guard();
  const db=await openDatabaseAsync(scope,{useNewConnection:true});
  return {...adapter(db),exec:sql=>db.execAsync(sql),close:()=>db.closeAsync()};
 },guard);
 return {
  preview:session.preview,
  async restore(mode:'replace'|'empty'){
   const result=await session.restore(transaction,mode);
   remindersChanged();
   return result;
  },
 };
}
