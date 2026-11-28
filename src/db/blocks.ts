import AsyncStorage from '@react-native-async-storage/async-storage';
import {readNotificationPreferences,NOTIFICATION_PREFERENCES_KEY} from '@/utils/notificationPreferences';
import {remindersChanged} from '@/utils/reminderChanges';
import type {SQLiteDatabase} from 'expo-sqlite';
import {getDatabase} from './database';
import {reconcileBlocks} from './blockEngine';
import {localStamp,validateBlock,validateBlockEdit,type BlockDraft} from '@/utils/trainingBlocks';
import {generateId} from '@/utils/id';
export type TrainingBlock={id:string;client_id:string;client_name:string;name:string;total:number;initial_used:number;used:number;start_date:string;end_date:string|null;closed:number};
export async function reconcileOnConnection(tx:SQLiteDatabase){
 // If preferences cannot be read, preserve scheduled status instead of silently completing.
 const autoComplete=await AsyncStorage.getItem(NOTIFICATION_PREFERENCES_KEY).then(raw=>readNotificationPreferences(raw).autoComplete,()=>false);
 await reconcileBlocks({all:<T>(sql:string,params:(string|number|null)[]=[])=>tx.getAllAsync<T>(sql,params),run:(sql,params=[])=>tx.runAsync(sql,params)},localStamp(),autoComplete);
}
export async function syncTrainingBlocks(){
 const db=await getDatabase();
 await db.withExclusiveTransactionAsync(reconcileOnConnection);
}
export async function getTrainingBlocks(clientId?:string):Promise<TrainingBlock[]>{
 const db=await getDatabase();let result:TrainingBlock[]=[];
 await db.withExclusiveTransactionAsync(async tx=>{
  await reconcileOnConnection(tx);
  result=await tx.getAllAsync<TrainingBlock>('SELECT b.*,c.name AS client_name,b.initial_used+(SELECT COUNT(*) FROM block_debits d WHERE d.block_id=b.id) AS used FROM training_blocks b JOIN clients c ON c.id=b.client_id'+(clientId?' WHERE b.client_id=?':'')+' ORDER BY b.closed,b.start_date DESC,b.id',clientId?[clientId]:[]);
 });return result;
}
export async function createTrainingBlock(clientId:string,draft:BlockDraft){
 validateBlock(draft);
 const db=await getDatabase();
 await db.withExclusiveTransactionAsync(async tx=>{
  const client=await tx.getFirstAsync<{id:string}>('SELECT id FROM clients WHERE id=? AND archived=0',[clientId]);
  if(!client)throw Error('Выберите активного подопечного');
  await tx.runAsync('INSERT INTO training_blocks(id,client_id,name,total,initial_used,start_date,end_date,created_local,closed) VALUES(?,?,?,?,?,?,?,?,0)',[generateId(),clientId,draft.name.trim(),draft.total,draft.initialUsed,draft.startDate,draft.endDate||null,localStamp()]);
 });
 remindersChanged();
}
export async function closeTrainingBlock(id:string){
 const db=await getDatabase();
 await db.withExclusiveTransactionAsync(async tx=>{
  await reconcileOnConnection(tx);
  const result=await tx.runAsync('UPDATE training_blocks SET closed=1 WHERE id=?',[id]);
  if(!result.changes)throw Error('Блок не найден');
 });
 remindersChanged();
}

export async function updateTrainingBlock(id:string,draft:BlockDraft){
 const db=await getDatabase();
 await db.withExclusiveTransactionAsync(async tx=>{
  await reconcileOnConnection(tx);
  const b=await tx.getFirstAsync<{start_date:string;closed:number;debits:number;first_date:string|null;last_date:string|null}>('SELECT b.start_date,b.closed,COUNT(d.event_id) AS debits,MIN(e.date) AS first_date,MAX(e.date) AS last_date FROM training_blocks b LEFT JOIN block_debits d ON d.block_id=b.id LEFT JOIN schedule_events e ON e.id=d.event_id WHERE b.id=? GROUP BY b.id',[id]);
  if(!b||b.closed)throw Error('Активный блок не найден');
  validateBlockEdit(draft,{startDate:b.start_date,debits:b.debits,firstDebitDate:b.first_date,lastDebitDate:b.last_date});
  await tx.runAsync('UPDATE training_blocks SET name=?,total=?,initial_used=?,start_date=?,end_date=? WHERE id=?',[draft.name.trim(),draft.total,draft.initialUsed,draft.startDate,draft.endDate||null,id]);
  await reconcileOnConnection(tx);
 });
 remindersChanged();
}
