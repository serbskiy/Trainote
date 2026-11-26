import {remindersChanged} from '@/utils/reminderChanges';
import {getDatabase} from './database';
import {reconcileOnConnection,syncTrainingBlocks} from './blocks';
import {defaultBlockKind,eligibleBlockKind} from '@/utils/trainingBlocks';
import {generateId} from '@/utils/id';
import {localDateKey} from '@/utils/calendarDate';
import {weeklyDates,recurringDates,type RepeatPattern} from '@/utils/calendarViews';
import {validateEvent,scheduleConflicts,type EventDraft,type EventKind,type EventStatus} from '@/utils/schedule';
export type ScheduleEvent=EventDraft&{id:string;participants:{id:string;name:string}[]};
type EventRow={id:string;title:string;kind:EventKind;date:string;time:string;duration:number;notes:string|null;status:EventStatus;count_block:number};
export async function getSchedule(from:string,to:string):Promise<ScheduleEvent[]>{
 await syncTrainingBlocks();
 const db=await getDatabase();
 const events=await db.getAllAsync<EventRow>("SELECT e.id,e.title,e.kind,e.date,e.time,e.duration,e.notes,e.status,COALESCE(r.counted,CASE WHEN e.kind IN ('personal','split') THEN 1 ELSE 0 END) AS count_block FROM schedule_events e LEFT JOIN schedule_block_rules r ON r.event_id=e.id WHERE e.date BETWEEN ? AND ? ORDER BY e.date,e.time,e.id",[from,to]);
 const people=await db.getAllAsync<{event_id:string;id:string;name:string}>('SELECT p.event_id,c.id,c.name FROM schedule_participants p JOIN clients c ON c.id=p.client_id JOIN schedule_events e ON e.id=p.event_id WHERE e.date BETWEEN ? AND ? ORDER BY c.name',[from,to]);
 const byEvent=new Map<string,{id:string;name:string}[]>();
 for(const p of people){const list=byEvent.get(p.event_id)??[];list.push({id:p.id,name:p.name});byEvent.set(p.event_id,list);}
 return events.map(e=>{const participants=byEvent.get(e.id)??[];return {...e,countBlock:!!e.count_block,notes:e.notes??'',clientIds:participants.map(p=>p.id),participants};});
}
export async function saveSchedule(draft:EventDraft,id?:string){
 const error=validateEvent(draft);if(error)throw new Error(error);
 const db=await getDatabase(),now=new Date().toISOString(),eventId=id??generateId();
 await db.withExclusiveTransactionAsync(async tx=>{
  if(id){
   const result=await tx.runAsync('UPDATE schedule_events SET title=?,kind=?,date=?,time=?,duration=?,notes=?,status=?,updated_at=? WHERE id=?',[draft.title.trim(),draft.kind,draft.date,draft.time,draft.duration,draft.notes.trim(),draft.status,now,id]);
   if(!result.changes)throw new Error('Событие не найдено');
  }else await tx.runAsync('INSERT INTO schedule_events(id,title,kind,date,time,duration,notes,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)',[eventId,draft.title.trim(),draft.kind,draft.date,draft.time,draft.duration,draft.notes.trim(),draft.status,now,now]);
  await tx.runAsync('INSERT OR REPLACE INTO schedule_block_rules(event_id,counted) VALUES(?,?)',[eventId,eligibleBlockKind(draft.kind)&&(draft.countBlock??defaultBlockKind(draft.kind))?1:0]);
  await tx.runAsync('DELETE FROM schedule_participants WHERE event_id=?',[eventId]);
  for(const clientId of draft.clientIds){
   const client=await tx.getFirstAsync<{id:string}>('SELECT id FROM clients WHERE id=?',[clientId]);
   if(!client)throw new Error('Подопечный не найден');
   await tx.runAsync('INSERT INTO schedule_participants(event_id,client_id) VALUES(?,?)',[eventId,clientId]);
  }
  await reconcileOnConnection(tx);
 });
 remindersChanged();
}

// Finite series: every occurrence is independent; duplicate/overlap checks run inside the transaction.
export async function inspectScheduleSeries(draft:EventDraft,dates:string[]){
 if(!dates.length||dates.length>120||new Set(dates).size!==dates.length)throw Error('Некорректная серия');
 const existing=await getSchedule(dates.slice().sort()[0],dates.slice().sort().at(-1)!);
 return scheduleConflicts(dates.map(date=>({...draft,date,status:'scheduled' as const})),existing);
}
async function insertScheduleSeries(draft:EventDraft,dates:string[],allowConflicts=false){
 const db=await getDatabase(),now=new Date().toISOString();
 const drafts=dates.map(date=>({...draft,date,status:'scheduled' as const}));
 if(!drafts.length||drafts.length>120||new Set(dates).size!==dates.length)throw Error('Некорректная серия');
 const nowLocal=new Date(),today=localDateKey(nowLocal),clock=String(nowLocal.getHours()).padStart(2,'0')+':'+String(nowLocal.getMinutes()).padStart(2,'0');
 for(const e of drafts){const error=validateEvent(e);if(error)throw Error(error);if(e.date<today||e.date===today&&e.time<clock)throw Error('Серия не может содержать прошедшие занятия');}
 await db.withExclusiveTransactionAsync(async tx=>{
  const ordered=dates.slice().sort(),args=[ordered[0],ordered.at(-1)!];
  const rows=await tx.getAllAsync<Omit<EventDraft,'clientIds'|'notes'>&{id:string;notes:string|null}>('SELECT id,title,kind,date,time,duration,notes,status FROM schedule_events WHERE date BETWEEN ? AND ?',args);
  const participants=await tx.getAllAsync<{event_id:string;client_id:string}>('SELECT p.event_id,p.client_id FROM schedule_participants p JOIN schedule_events e ON e.id=p.event_id WHERE e.date BETWEEN ? AND ?',args);
  const byEvent=new Map<string,string[]>();for(const p of participants){const list=byEvent.get(p.event_id)??[];list.push(p.client_id);byEvent.set(p.event_id,list);}
  const existing=rows.map(e=>({...e,notes:e.notes??'',clientIds:byEvent.get(e.id)??[]}));
  const report=scheduleConflicts(drafts,existing);
  if(report.duplicates)throw Error('Найдено повторяющихся событий: '+report.duplicates+'. Измените даты серии.');
  if(report.conflicts&&!allowConflicts)throw Error('Найдено пересечений: '+report.conflicts+'. Проверьте расписание и подтвердите повторно.');
  for(const clientId of draft.clientIds){
   if(!await tx.getFirstAsync('SELECT id FROM clients WHERE id=? AND archived=0',[clientId]))throw Error('Выберите активного подопечного');
  }
  for(const e of drafts){
   const id=generateId();
   await tx.runAsync('INSERT INTO schedule_events(id,title,kind,date,time,duration,notes,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)',[id,e.title.trim(),e.kind,e.date,e.time,e.duration,e.notes.trim(),e.status,now,now]);
   await tx.runAsync('INSERT OR REPLACE INTO schedule_block_rules(event_id,counted) VALUES(?,?)',[id,eligibleBlockKind(e.kind)&&(e.countBlock??defaultBlockKind(e.kind))?1:0]);
   for(const clientId of e.clientIds)await tx.runAsync('INSERT INTO schedule_participants(event_id,client_id) VALUES(?,?)',[id,clientId]);
  }
  await reconcileOnConnection(tx);
 });
 remindersChanged();
}
export function saveWeeklySchedule(draft:EventDraft,count:number,allowConflicts=false){return insertScheduleSeries(draft,weeklyDates(draft.date,count),allowConflicts);}
export function saveRecurringSchedule(draft:EventDraft,pattern:RepeatPattern,allowConflicts=false){return insertScheduleSeries(draft,recurringDates(draft.date,pattern),allowConflicts);}
export async function deleteSchedule(id:string){
 const db=await getDatabase();
 await db.withExclusiveTransactionAsync(async tx=>{
  await tx.runAsync('DELETE FROM schedule_participants WHERE event_id=?',[id]);
  const result=await tx.runAsync('DELETE FROM schedule_events WHERE id=?',[id]);
  if(!result.changes)throw new Error('Событие не найдено');
  await reconcileOnConnection(tx);
 });
 remindersChanged();
}
