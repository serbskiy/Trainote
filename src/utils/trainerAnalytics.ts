import {localDateKey} from './calendarDate.ts';
import type {EventDraft,EventKind} from './schedule.ts';
const TRAINING_KINDS:ReadonlySet<EventKind>=new Set(['personal','split','intro','smart','group','online']);
export function analyticsRange(today:Date,days:7|30){
 const start=new Date(today.getTime());start.setDate(start.getDate()-(days-1));
 return {from:localDateKey(start),to:localDateKey(today)};
}
type Event=Pick<EventDraft,'kind'|'status'|'date'|'duration'|'clientIds'>;
type Client={archived:number;trainingFormat?:'unspecified'|'online'|'offline'};
export function trainerAnalytics(events:Event[],clients:Client[],from:string,to:string){
 const active=clients.filter(c=>!c.archived);
 const trainings=events.filter(e=>e.date>=from&&e.date<=to&&TRAINING_KINDS.has(e.kind));
 const completed=trainings.filter(e=>e.status==='completed');
 const byDay=new Map<string,{date:string;count:number;minutes:number}>();
 for(const e of completed){
  const d=byDay.get(e.date)??{date:e.date,count:0,minutes:0};
  d.count++;d.minutes+=e.duration;byDay.set(e.date,d);
 }
 return {active:active.length,archived:clients.length-active.length,
 online:active.filter(c=>c.trainingFormat==='online').length,
 offline:active.filter(c=>c.trainingFormat==='offline').length,
 unspecified:active.filter(c=>!c.trainingFormat||c.trainingFormat==='unspecified').length,
 completed:completed.length,scheduled:trainings.filter(e=>e.status==='scheduled').length,
 cancelled:trainings.filter(e=>e.status==='cancelled').length,noShow:trainings.filter(e=>e.status==='no_show').length,
 minutes:completed.reduce((n,e)=>n+e.duration,0),
 served:new Set(completed.flatMap(e=>e.clientIds)).size,
 days:[...byDay.values()].sort((a,b)=>a.date.localeCompare(b.date))};
}
