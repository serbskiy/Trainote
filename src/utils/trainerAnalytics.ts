import {localDateKey} from './calendarDate.ts';
import {validDate,minutes} from './schedule.ts';
import type {EventDraft,EventKind} from './schedule.ts';
const TRAINING_KINDS:ReadonlySet<EventKind>=new Set(['personal','split','intro','smart','group','online']);
export function analyticsRange(today:Date,days:7|30|90){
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

export function validateAnalyticsRange(from:string,to:string,today:string){
 if(!validDate(from)||!validDate(to)||from<'1900-01-01'||to>today||from>to)return 'Выберите корректный период, не позднее сегодняшнего дня';
 if((Date.parse(to+'T00:00:00Z')-Date.parse(from+'T00:00:00Z'))/86400000>=366)return 'Выберите не более 366 дней';
 return null;
}
type PeriodEvent=Event&Pick<EventDraft,'time'>&{id:string};
type PeriodClient=Client&{id:string;name:string};
type Debit={event_id:string;client_id:string};
const regular=new Set<EventKind>(['personal','split','group','online']);
const stamp=(e:PeriodEvent)=>Date.parse(e.date+'T00:00:00Z')/60000+minutes(e.time);
export function clientPeriodAnalytics(events:PeriodEvent[],clients:PeriodClient[],debits:Debit[],from:string,to:string){
 const known=new Set(clients.map(c=>c.id)),current=clients.filter(c=>!c.archived);
 const completed=events.filter(e=>e.status==='completed'&&TRAINING_KINDS.has(e.kind)&&e.date>=from&&e.date<=to&&Number.isFinite(stamp(e)));
 const seen=new Set(completed.flatMap(e=>e.clientIds));
 const attended=current.filter(c=>seen.has(c.id)),inactive=current.filter(c=>!seen.has(c.id));
 const firstIntro=new Map<string,number>();
 let anonymousIntros=0;
 for(const e of completed.filter(e=>e.kind==='intro')){
  const ids=e.clientIds.filter(id=>known.has(id));
  if(!ids.length){anonymousIntros++;continue;}
  for(const id of ids){const end=stamp(e)+e.duration;firstIntro.set(id,Math.min(firstIntro.get(id)??Infinity,end));}
 }
 const debitKeys=new Set(debits.map(d=>JSON.stringify([d.event_id,d.client_id])));
 const converted=new Set<string>(),blockConverted=new Set<string>();
 for(const e of completed.filter(e=>regular.has(e.kind))){
  for(const id of e.clientIds){
   const introEnd=firstIntro.get(id);
   if(introEnd===undefined||stamp(e)<introEnd)continue;
   converted.add(id);
   if(debitKeys.has(JSON.stringify([e.id,id])))blockConverted.add(id);
  }
 }
 const cohort=firstIntro.size;
 return {attended,inactive,cohort,anonymousIntros,converted:converted.size,blockConverted:blockConverted.size,conversion:cohort?Math.round(converted.size/cohort*100):null,blockConversion:cohort?Math.round(blockConverted.size/cohort*100):null};
}
