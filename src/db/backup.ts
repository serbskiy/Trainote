import {remindersChanged} from '@/utils/reminderChanges';
import type {SQLiteDatabase} from 'expo-sqlite';
import {getDatabase} from './database';
import {snapshot,replaceFromBackup,transferIntoEmptyWorkspace,type BackupConnection} from './backupEngine';
import {parseBackup,type Backup} from '@/utils/backup';
function adapter(tx:SQLiteDatabase):BackupConnection{
 return {all:<T>(sql:string,params:(string|number|null)[]=[])=>tx.getAllAsync<T>(sql,params),run:(sql,params=[])=>tx.runAsync(sql,params)};
}
export async function exportBackup(){
 const db=await getDatabase();let raw='';
 await db.withExclusiveTransactionAsync(async tx=>{raw=JSON.stringify(await snapshot(adapter(tx)));});
 // A copy that cannot be restored is not a successful export.
 parseBackup(raw);return raw;
}
export async function restoreBackup(backup:Backup){
 const db=await getDatabase();
 await db.withExclusiveTransactionAsync(async tx=>{await replaceFromBackup(adapter(tx),backup);});
 remindersChanged();
}

export async function transferBackup(backup:Backup){
 const db=await getDatabase();
 await db.withExclusiveTransactionAsync(async tx=>{await transferIntoEmptyWorkspace(adapter(tx),backup);});
 remindersChanged();
}
