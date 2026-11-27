import {remindersChanged} from '@/utils/reminderChanges';
import {getDatabase} from './database';
import {reconcileOnConnection} from './blocks';
import {generateId} from '@/utils/id';
import {prepareImport,dateValue,type EventInput,type ImportMode,type ImportRow,type KnownClient,type KnownEvent} from '@/utils/importData';
import {validDate} from '@/utils/schedule';
import type * as SQLite from 'expo-sqlite';
async function context(db:SQLite.SQLiteDatabase,input:ImportRow[],mode:ImportMode){
 const clients=await db.getAllAsync<KnownClient>('SELECT id,name,phone,archived FROM clients');
 if(mode==='clients')return {clients,events:[] as KnownEvent[]};
 const dates=[...new Set(input.map(r=>dateValue((r.data as EventInput).date)).filter(validDate))].sort();
 if(!dates.length)return {clients,events:[] as KnownEvent[]};
 const from=dates[0],to=dates[dates.length-1],args=[from,to];
 const rows=await db.getAllAsync<Omit<KnownEvent,'clientIds'|'notes'>&{id:string;notes:string|null}>('SELECT id,title,kind,date,time,duration,notes,status FROM schedule_events WHERE date BETWEEN ? AND ?',args);
 const participants=await db.getAllAsync<{event_id:string;client_id:string}>('SELECT p.event_id,p.client_id FROM schedule_participants p JOIN schedule_events e ON e.id=p.event_id WHERE e.date BETWEEN ? AND ?',args);
 const byEvent=new Map<string,string[]>();for(const p of participants){const list=byEvent.get(p.event_id)??[];list.push(p.client_id);byEvent.set(p.event_id,list);}
 const events=rows.map(e=>({...e,notes:e.notes??'',clientIds:byEvent.get(e.id)??[]}));
 return {clients,events};
}
export async function previewImport(rows:ImportRow[],mode:ImportMode){
 const db=await getDatabase();let result:ReturnType<typeof prepareImport>=[];
 await db.withExclusiveTransactionAsync(async tx=>{const c=await context(tx,rows,mode);result=prepareImport(rows,mode,c.clients,c.events);});
 return result;
}
export async function commitImport(rows:ImportRow[],mode:ImportMode,allowConflicts=false){
 const db=await getDatabase(),now=new Date().toISOString();
 let count=0;
 await db.withExclusiveTransactionAsync(async tx=>{
  const c=await context(tx,rows,mode),prepared=prepareImport(rows,mode,c.clients,c.events);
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
