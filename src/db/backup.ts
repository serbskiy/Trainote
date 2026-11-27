import {remindersChanged} from '@/utils/reminderChanges';
import type {SQLiteDatabase} from 'expo-sqlite';
import {getDatabase} from './database';
import {draftWriteGate} from './draftWriteGate';
import {exportSnapshot,replaceFromBackup,transferIntoEmptyWorkspace,type BackupConnection} from './backupEngine';
import {type Backup} from '@/utils/backup';
function adapter(tx:SQLiteDatabase):BackupConnection{
 return {all:<T>(sql:string,params:(string|number|null)[]=[])=>tx.getAllAsync<T>(sql,params),run:(sql,params=[])=>tx.runAsync(sql,params)};
}
export function exportBackup(){return draftWriteGate.run(async()=>{
 const db=await getDatabase();let raw='';
 await db.withExclusiveTransactionAsync(async tx=>{raw=await exportSnapshot(adapter(tx));});
 return raw;
});}
export async function restoreBackup(backup:Backup){
 await draftWriteGate.replace(async()=>{const db=await getDatabase();await db.withExclusiveTransactionAsync(async tx=>{await replaceFromBackup(adapter(tx),backup);});});
 remindersChanged();
}

export async function transferBackup(backup:Backup){
 await draftWriteGate.replace(async()=>{const db=await getDatabase();await db.withExclusiveTransactionAsync(async tx=>{await transferIntoEmptyWorkspace(adapter(tx),backup);});});
 remindersChanged();
}
