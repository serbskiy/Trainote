import {remindersChanged} from '@/utils/reminderChanges';
import {getDatabase} from './database';
import {reconcileOnConnection} from './blocks';
import {readScheduleSnapshot,assertScheduleRange,assertScheduleParticipant,type ScheduleEvent} from './scheduleSnapshot';
export type {ScheduleEvent} from './scheduleSnapshot';
import {defaultBlockKind,eligibleBlockKind} from '@/utils/trainingBlocks';
import {generateId} from '@/utils/id';
import {localDateKey} from '@/utils/calendarDate';
import {weeklyDates,recurringDates,shiftLocalDate,type RepeatPattern} from '@/utils/calendarViews';
import {validateEvent,scheduleConflicts,EVENT_STATUSES,type EventStatus,type EventDraft} from '@/utils/schedule';
export async function getSchedule(from:string,to:string):Promise<ScheduleEvent[]>{
 assertScheduleRange(from,to);
 const db=await getDatabase();
 let events:ScheduleEvent[]=[];
 await db.withExclusiveTransactionAsync(async tx=>{
  await reconcileOnConnection(tx);
  events=await readScheduleSnapshot({all:<T>(sql:string,params:(string|number|null)[]=[])=>tx.getAllAsync<T>(sql,params)},from,to);
 });
 return events;
}
export async function saveSchedule(draft:EventDraft,id?:string){
 const error=validateEvent(draft);if(error)throw new Error(error);
 const db=await getDatabase(),now=new Date().toISOString(),eventId=id??generateId();
 await db.withExclusiveTransactionAsync(async tx=>{
  const previous=id?new Set((await tx.getAllAsync<{client_id:string}>('SELECT client_id FROM schedule_participants WHERE event_id=?',[id])).map(p=>p.client_id)):new Set<string>();
  if(id){
   const result=await tx.runAsync('UPDATE schedule_events SET title=?,kind=?,date=?,time=?,duration=?,notes=?,status=?,updated_at=? WHERE id=?',[draft.title.trim(),draft.kind,draft.date,draft.time,draft.duration,draft.notes.trim(),draft.status,now,id]);
   if(!result.changes)throw new Error('Событие не найдено');
  }else await tx.runAsync('INSERT INTO schedule_events(id,title,kind,date,time,duration,notes,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)',[eventId,draft.title.trim(),draft.kind,draft.date,draft.time,draft.duration,draft.notes.trim(),draft.status,now,now]);
  await tx.runAsync('INSERT OR REPLACE INTO schedule_block_rules(event_id,counted) VALUES(?,?)',[eventId,eligibleBlockKind(draft.kind)&&(draft.countBlock??defaultBlockKind(draft.kind))?1:0]);
  await tx.runAsync('DELETE FROM schedule_participants WHERE event_id=?',[eventId]);
  for(const clientId of draft.clientIds){
   const client=await tx.getFirstAsync<{archived:number|null}>('SELECT archived FROM clients WHERE id=?',[clientId]);
   assertScheduleParticipant(client,previous.has(clientId));
   await tx.runAsync('INSERT INTO schedule_participants(event_id,client_id) VALUES(?,?)',[eventId,clientId]);
  }
  await reconcileOnConnection(tx);
 });
 remindersChanged();
}

// Finite series: every occurrence is independent; duplicate/overlap checks run inside the transaction.
export async function inspectScheduleSeries(draft:EventDraft,dates:string[]){
 if(!dates.length||dates.length>120||new Set(dates).size!==dates.length)throw Error('Некорректная серия');
 const existing=await getSchedule(shiftLocalDate(dates.slice().sort()[0],-1),shiftLocalDate(dates.slice().sort().at(-1)!,1));
 return scheduleConflicts(dates.map(date=>({...draft,date,status:'scheduled' as const})),existing);
}
async function insertScheduleSeries(draft:EventDraft,dates:string[],allowConflicts=false){
 const db=await getDatabase(),now=new Date().toISOString();
 const drafts=dates.map(date=>({...draft,date,status:'scheduled' as const}));
 if(!drafts.length||drafts.length>120||new Set(dates).size!==dates.length)throw Error('Некорректная серия');
 const nowLocal=new Date(),today=localDateKey(nowLocal),clock=String(nowLocal.getHours()).padStart(2,'0')+':'+String(nowLocal.getMinutes()).padStart(2,'0');
 for(const e of drafts){const error=validateEvent(e);if(error)throw Error(error);if(e.date<today||e.date===today&&e.time<clock)throw Error('Серия не может содержать прошедшие занятия');}
 await db.withExclusiveTransactionAsync(async tx=>{
  const ordered=dates.slice().sort(),args=[shiftLocalDate(ordered[0],-1),shiftLocalDate(ordered.at(-1)!,1)];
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

// Quick status changes never replace participants, notes, or block rules.
export async function setScheduleStatus(id:string,status:EventStatus){
 if(!Object.prototype.hasOwnProperty.call(EVENT_STATUSES,status))throw Error('Неизвестный статус');
 const db=await getDatabase();
 await db.withExclusiveTransactionAsync(async tx=>{
  const row=await tx.getFirstAsync<{date:string}>('SELECT date FROM schedule_events WHERE id=?',[id]);
  if(!row)throw Error('Событие не найдено');
  if(status==='completed'&&row.date>localDateKey(new Date()))throw Error('Нельзя завершить занятие будущей даты');
  await tx.runAsync('UPDATE schedule_events SET status=?,updated_at=? WHERE id=?',[status,new Date().toISOString(),id]);
  await reconcileOnConnection(tx);
 });
 remindersChanged();
}
