export const EVENT_KINDS = {
 personal:'Персональная',split:'Сплит',intro:'Вводная',smart:'SMART',group:'Групповая',
 online:'Онлайн',task:'Рабочая задача',personal_task:'Личное дело',
 own_workout:'Своя тренировка',study:'Учёба',duty:'Дежурство',routine:'Распорядок дня',
} as const;
export type EventKind=keyof typeof EVENT_KINDS;
export const EVENT_STATUSES={scheduled:'Запланировано',completed:'Завершено',cancelled:'Отменено',no_show:'Неявка'} as const;
export type EventStatus=keyof typeof EVENT_STATUSES;
export type EventDraft={title:string;kind:EventKind;date:string;time:string;duration:number;notes:string;status:EventStatus;clientIds:string[];countBlock?:boolean};
export function minutes(time:string){
 if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))return NaN;
 const [h,m]=time.split(':').map(Number);return h*60+m;
}
export function validDate(value:string){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
 const d=new Date(value+'T12:00:00Z');
 return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===value;
}
export function validateEvent(e:EventDraft):string|null{
 if(!Object.prototype.hasOwnProperty.call(EVENT_KINDS,e.kind)||!Object.prototype.hasOwnProperty.call(EVENT_STATUSES,e.status))return 'Неизвестный тип или статус';
 if(!e.title.trim())return 'Введите название';
 if(!validDate(e.date))return 'Введите дату в формате ГГГГ-ММ-ДД';
 if(!Number.isFinite(minutes(e.time)))return 'Введите время в формате ЧЧ:ММ';
 if(!Number.isSafeInteger(e.duration)||e.duration<1||e.duration>1440)return 'Длительность от 1 до 1440 минут';
 const count=new Set(e.clientIds).size;
 if(count!==e.clientIds.length)return 'Участники не должны повторяться';
 if(e.kind==='personal'&&count!==1)return 'Выберите одного подопечного';
 if(e.kind==='split'&&count!==2)return 'Выберите двух подопечных';
 if(e.kind==='intro'&&count>1)return 'Выберите не больше одного подопечного';
 if(['personal_task','own_workout','study','routine','duty'].includes(e.kind)&&count!==0)return 'Личное дело не требует участников';
 return null;
}
export function overlaps(a:Pick<EventDraft,'date'|'time'|'duration'>,b:Pick<EventDraft,'date'|'time'|'duration'>){
 const x=Date.parse(a.date+'T00:00:00Z')/60000+minutes(a.time),y=Date.parse(b.date+'T00:00:00Z')/60000+minutes(b.time);
 return x<y+b.duration&&y<x+a.duration;
}
export function endTime(time:string,duration:number){
 const total=minutes(time)+duration;
 if(!Number.isFinite(total))return '—';
 const n=total%1440;return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')+(total>=1440?' (+1 день)':'');
}

export const activeEvent=(e:Pick<EventDraft,'status'>)=>e.status!=='cancelled'&&e.status!=='no_show';
export function scheduleEventKey(e:EventDraft){
 return JSON.stringify([e.date,e.time,e.duration,e.title.trim().replace(/\s+/g,' ').toLocaleLowerCase('ru-RU'),e.kind,[...e.clientIds].sort()]);
}
export function scheduleConflicts(drafts:EventDraft[],existing:EventDraft[]){
 const seen=new Set(existing.map(scheduleEventKey)),accepted:EventDraft[]=[];
 let duplicates=0,conflicts=0;
 for(const draft of drafts){
  const key=scheduleEventKey(draft);
  if(seen.has(key)){duplicates++;continue;}
  if(activeEvent(draft)&&[...existing,...accepted].some(e=>activeEvent(e)&&overlaps(draft,e)))conflicts++;
  seen.add(key);accepted.push(draft);
 }
 return {duplicates,conflicts};
}

// Calendar-only projection. Never save these clipped fragments as separate sessions.
export function eventDaySegment(e:Pick<EventDraft,'date'|'time'|'duration'>,day:string){
 const offset=(Date.parse(day+'T00:00:00Z')-Date.parse(e.date+'T00:00:00Z'))/60000;
 const start=minutes(e.time)-offset,end=start+e.duration;
 if(!Number.isFinite(start)||!Number.isFinite(end)||end<=0||start>=1440||end<=start)return null;
 return {start:Math.max(0,start),end:Math.min(1440,end),continuation:start<0,continues:end>1440};
}
export function clockLabel(n:number){return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');}
export const eventsOnDay=<T extends Pick<EventDraft,'date'|'time'|'duration'>>(events:T[],day:string)=>events.filter(e=>eventDaySegment(e,day)!==null).sort((a,b)=>eventDaySegment(a,day)!.start-eventDaySegment(b,day)!.start);
