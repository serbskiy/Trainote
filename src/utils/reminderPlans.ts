import type {NotificationPreferences} from './notificationPreferences.ts';
import {localDateKey} from './calendarDate.ts';
type Event={id:string;date:string;time:string;status:string;kind:string;duration?:number;clientIds?:string[]};
type Block={id:string;total:number;used:number;start_date:string;end_date:string|null;closed:number};
export type Reminder={key:string;at:number;title:string;body:string};
export const REMINDER_LIMIT=48;
const kinds=new Set(['personal','split','intro','smart','group','online']);
export function reminderPlans(events:Event[],blocks:Block[],prefs:NotificationPreferences,now:number):Reminder[]{
 if(!prefs.enabled)return [];
 const out:Reminder[]=[];
 const horizon=new Date(now);horizon.setDate(horizon.getDate()+14);horizon.setHours(23,59,59,999);
 const push=(r:Reminder)=>{if(Number.isFinite(r.at)&&r.at>now+1000&&r.at<=horizon.getTime())out.push(r);};
 const active=events.filter(e=>e.status==='scheduled'&&kinds.has(e.kind));
 if(prefs.upcoming)for(const e of active){
  const start=new Date(e.date+'T'+e.time+':00').getTime();
  const planned=start-prefs.upcomingMinutes*60000;
  // Stable fallback times avoid creating repeated notifications on every refresh.
  const at=planned>now+1000?planned:start-60000>now+1000?start-60000:start;
  push({key:'event:'+e.id,at,title:at===start?'Начинается занятие':'Скоро занятие',body:at===start?'Откройте расписание Trainote.':'До начала '+Math.round((start-at)/60000)+' мин. Откройте расписание Trainote.'});
 }
 if(prefs.tomorrow){
  const dates=[...new Set(active.map(e=>e.date))];
  for(const day of dates){
   const t=new Date(day+'T20:00:00');t.setDate(t.getDate()-1);
   push({key:'tomorrow:'+day,at:t.getTime(),title:'Расписание на завтра',body:'Проверьте завтрашние занятия в Trainote.'});
  }
 }
 if(prefs.wellbeing){
  const days=new Set<string>();
  for(const e of events){
   if(e.status!=='completed'||!kinds.has(e.kind)||!e.clientIds?.length)continue;
   const t=new Date(e.date+'T'+e.time+':00');t.setMinutes(t.getMinutes()+(e.duration??0));t.setDate(t.getDate()+1);t.setHours(9,30,0,0);
   if(Number.isFinite(t.getTime()))days.add(localDateKey(t));
  }
  for(const day of days)push({key:'wellbeing:'+day,at:new Date(day+'T09:30:00').getTime(),title:'Самочувствие подопечных',body:'Уточните самочувствие после проведённых занятий.'});
 }
 if(prefs.blocks)for(const b of blocks){
  if(b.closed||b.used>=b.total||!b.end_date)continue;
  const t=new Date(b.end_date+'T09:00:00');t.setDate(t.getDate()-1);
  push({key:'block:'+b.id,at:t.getTime(),title:'Срок блока заканчивается',body:'Проверьте остатки занятий и сроки блоков.'});
 }
 // Keep reminders within iOS pending-notification budget and avoid names/notes.
 return out.sort((a,b)=>a.at-b.at||a.key.localeCompare(b.key)).slice(0,REMINDER_LIMIT);
}
export function reminderRange(now:number){
 const from=new Date(now),to=new Date(now);from.setDate(from.getDate()-2);to.setDate(to.getDate()+14);
 return {from:localDateKey(from),to:localDateKey(to)};
}
