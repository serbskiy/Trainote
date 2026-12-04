import {activeEvent,minutes,type EventDraft,type EventKind} from './schedule.ts';
type DayEvent=Pick<EventDraft,'kind'|'status'|'date'|'time'|'duration'>;
export type DayCategory='training'|'personal'|'work';
const training:ReadonlySet<EventKind>=new Set(['personal','split','intro','smart','group','online']);
const personal:ReadonlySet<EventKind>=new Set(['own_workout','personal_task','routine']);
export function dayCategory(kind:EventKind):DayCategory{return training.has(kind)?'training':personal.has(kind)?'personal':'work';}
function counters(events:DayEvent[]){
 const active=events.filter(activeEvent),completed=active.filter(e=>e.status==='completed').length;
 return {total:active.length,completed,remaining:active.length-completed,duration:active.reduce((sum,e)=>sum+e.duration,0),ratio:active.length?completed/active.length:0};
}
// Display model only. No status changes, no database access or block reconciliation.
export function workdayModel<T extends DayEvent>(events:T[],today:string,clock:string){
 const day=events.filter(e=>e.date===today),active=day.filter(activeEvent),now=minutes(clock);
 const next=active.filter(e=>e.status==='scheduled'&&minutes(e.time)>=now).sort((a,b)=>a.time.localeCompare(b.time))[0]??null;
 const categories={training:counters(day.filter(e=>dayCategory(e.kind)==='training')),personal:counters(day.filter(e=>dayCategory(e.kind)==='personal')),work:counters(day.filter(e=>dayCategory(e.kind)==='work'))};
 return {active,...counters(day),next,categories};
}
