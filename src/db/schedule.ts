import {getDatabase} from './database';
import {generateId} from '@/utils/id';
import {validateEvent,type EventDraft,type EventKind,type EventStatus} from '@/utils/schedule';
export type ScheduleEvent=EventDraft&{id:string;participants:{id:string;name:string}[]};
type EventRow={id:string;title:string;kind:EventKind;date:string;time:string;duration:number;notes:string|null;status:EventStatus};
export async function getSchedule(from:string,to:string):Promise<ScheduleEvent[]>{
 const db=await getDatabase();
 const events=await db.getAllAsync<EventRow>('SELECT id,title,kind,date,time,duration,notes,status FROM schedule_events WHERE date BETWEEN ? AND ? ORDER BY date,time,id',[from,to]);
 const people=await db.getAllAsync<{event_id:string;id:string;name:string}>('SELECT p.event_id,c.id,c.name FROM schedule_participants p JOIN clients c ON c.id=p.client_id JOIN schedule_events e ON e.id=p.event_id WHERE e.date BETWEEN ? AND ? ORDER BY c.name',[from,to]);
 return events.map(e=>{const participants=people.filter(p=>p.event_id===e.id).map(p=>({id:p.id,name:p.name}));return {...e,notes:e.notes??'',clientIds:participants.map(p=>p.id),participants};});
}
export async function saveSchedule(draft:EventDraft,id?:string){
 const error=validateEvent(draft);if(error)throw new Error(error);
 const db=await getDatabase(),now=new Date().toISOString(),eventId=id??generateId();
 await db.withExclusiveTransactionAsync(async tx=>{
  if(id){
   const result=await tx.runAsync('UPDATE schedule_events SET title=?,kind=?,date=?,time=?,duration=?,notes=?,status=?,updated_at=? WHERE id=?',[draft.title.trim(),draft.kind,draft.date,draft.time,draft.duration,draft.notes.trim(),draft.status,now,id]);
   if(!result.changes)throw new Error('Событие не найдено');
  }else await tx.runAsync('INSERT INTO schedule_events(id,title,kind,date,time,duration,notes,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)',[eventId,draft.title.trim(),draft.kind,draft.date,draft.time,draft.duration,draft.notes.trim(),draft.status,now,now]);
  await tx.runAsync('DELETE FROM schedule_participants WHERE event_id=?',[eventId]);
  for(const clientId of draft.clientIds){
   const client=await tx.getFirstAsync<{id:string}>('SELECT id FROM clients WHERE id=?',[clientId]);
   if(!client)throw new Error('Подопечный не найден');
   await tx.runAsync('INSERT INTO schedule_participants(event_id,client_id) VALUES(?,?)',[eventId,clientId]);
  }
 });
}
