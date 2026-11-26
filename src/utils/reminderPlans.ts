import type {NotificationPreferences} from './notificationPreferences.ts';
import {localDateKey} from './calendarDate.ts';
type Event={id:string;date:string;time:string;status:string;kind:string};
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
  push({key:'event:'+e.id,at:start-15*60000,title:'Скоро занятие',body:'До начала 15 минут. Откройте расписание Trainote.'});
 }
 if(prefs.tomorrow){
  const dates=[...new Set(active.map(e=>e.date))];
  for(const day of dates){
   const t=new Date(day+'T20:00:00');t.setDate(t.getDate()-1);
   push({key:'tomorrow:'+day,at:t.getTime(),title:'Расписание на завтра',body:'Проверьте завтрашние занятия в Trainote.'});
  }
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
 const from=new Date(now),to=new Date(now);to.setDate(to.getDate()+14);
 return {from:localDateKey(from),to:localDateKey(to)};
}
