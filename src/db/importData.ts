import {remindersChanged} from '@/utils/reminderChanges';
import {getDatabase} from './database';
import {reconcileOnConnection} from './blocks';
import {generateId} from '@/utils/id';
import {prepareImport,type ImportMode,type ImportRow,type KnownClient,type KnownEvent} from '@/utils/importData';
import type * as SQLite from 'expo-sqlite';
async function context(db:SQLite.SQLiteDatabase){
 const clients=await db.getAllAsync<KnownClient>('SELECT id,name,phone,archived FROM clients');
 const rows=await db.getAllAsync<Omit<KnownEvent,'clientIds'|'notes'>&{id:string;notes:string|null}>('SELECT id,title,kind,date,time,duration,notes,status FROM schedule_events');
 const participants=await db.getAllAsync<{event_id:string;client_id:string}>('SELECT event_id,client_id FROM schedule_participants');
 const events=rows.map(e=>({...e,notes:e.notes??'',clientIds:participants.filter(p=>p.event_id===e.id).map(p=>p.client_id)}));
 return {clients,events};
}
export async function previewImport(rows:ImportRow[],mode:ImportMode){
 const db=await getDatabase(),c=await context(db);
 return prepareImport(rows,mode,c.clients,c.events);
}
export async function commitImport(rows:ImportRow[],mode:ImportMode,allowConflicts=false){
 const db=await getDatabase(),now=new Date().toISOString();
 let count=0;
 await db.withExclusiveTransactionAsync(async tx=>{
  const c=await context(tx),prepared=prepareImport(rows,mode,c.clients,c.events);
  if(prepared.some(p=>p.state!=='ready'))throw new Error('Данные изменились. Обновите предварительный просмотр.');
  if(!allowConflicts&&prepared.some(p=>p.conflict))throw Error('Обнаружены пересечения. Проверьте предварительный просмотр и подтвердите импорт.');
  for(const p of prepared){
   const id=generateId();
   if(p.client){const a=p.client;await tx.runAsync('INSERT INTO clients(id,name,phone,telegram,email,goal,notes,avatar_color,archived,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)',[id,a.name,a.phone||null,a.telegram||null,a.email||null,a.goal||null,a.notes||null,null,0,now,now]);}
   else if(p.event){const e=p.event;await tx.runAsync('INSERT INTO schedule_events(id,title,kind,date,time,duration,notes,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)',[id,e.title,e.kind,e.date,e.time,e.duration,e.notes,e.status,now,now]);for(const clientId of e.clientIds)await tx.runAsync('INSERT INTO schedule_participants(event_id,client_id) VALUES(?,?)',[id,clientId]);}
   count++;
  }
  if(mode!=='clients')await reconcileOnConnection(tx);
 });
 if(mode!=='clients')remindersChanged();
 return count;
}
