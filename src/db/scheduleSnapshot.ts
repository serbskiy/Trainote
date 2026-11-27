import {validDate,type EventDraft} from '../utils/schedule.ts';
type Params=(string|number|null)[];
type Connection={all:<T>(sql:string,params?:Params)=>Promise<T[]>};
export type ScheduleEvent=EventDraft&{id:string;participants:{id:string;name:string}[]};
type EventRow=Pick<EventDraft,'title'|'kind'|'date'|'time'|'duration'|'status'>&{id:string;notes:string|null;count_block:number};
export function assertScheduleRange(from:string,to:string){
 if(!validDate(from)||!validDate(to)||from>to)throw Error('Некорректный период календаря');
}
// Must run within the same transaction as reconciliation and both reads.
export async function readScheduleSnapshot(db:Connection,from:string,to:string):Promise<ScheduleEvent[]>{
 assertScheduleRange(from,to);
 const events=await db.all<EventRow>("SELECT e.id,e.title,e.kind,e.date,e.time,e.duration,e.notes,e.status,COALESCE(r.counted,CASE WHEN e.kind IN ('personal','split') THEN 1 ELSE 0 END) AS count_block FROM schedule_events e LEFT JOIN schedule_block_rules r ON r.event_id=e.id WHERE e.date BETWEEN ? AND ? ORDER BY e.date,e.time,e.id",[from,to]);
 const people=await db.all<{event_id:string;id:string;name:string}>('SELECT p.event_id,c.id,c.name FROM schedule_participants p JOIN clients c ON c.id=p.client_id JOIN schedule_events e ON e.id=p.event_id WHERE e.date BETWEEN ? AND ? ORDER BY c.name,c.id',[from,to]);
 const byEvent=new Map<string,{id:string;name:string}[]>();
 for(const p of people){const list=byEvent.get(p.event_id)??[];list.push({id:p.id,name:p.name});byEvent.set(p.event_id,list);}
 return events.map(e=>{const participants=byEvent.get(e.id)??[];return {...e,countBlock:!!e.count_block,notes:e.notes??'',clientIds:participants.map(p=>p.id),participants};});
}
// Existing archived participants may remain on an edited event, but never be newly added.
export function assertScheduleParticipant(client:{archived:number|null}|null,alreadyAttached:boolean){
 if(!client)throw Error('Подопечный не найден');
 if(client.archived&&!alreadyAttached)throw Error('Выберите активного подопечного');
}
