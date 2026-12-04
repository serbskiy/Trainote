import ICAL from 'ical.js';
import {localDateKey} from './calendarDate.ts';
import {shiftLocalDate} from './calendarViews.ts';
import {validDate} from './schedule.ts';
import type {ImportRow,EventInput} from './importData.ts';
export type CalendarImport={rows:ImportRow[];warnings:string[]};
export type CalendarImportRange={from:string;to:string};
type Component=InstanceType<typeof ICAL.Component>;
type Property=InstanceType<typeof ICAL.Property>;
type Time=InstanceType<typeof ICAL.Time>;
const MAX_ROWS=1000,MAX_ITERATIONS=20000;
export function calendarRows(raw:string,range?:CalendarImportRange):CalendarImport{
 if(raw.length>300000||raw.includes('\u0000'))throw Error('Некорректный ICS или превышен размер 300 тыс. символов');
 if(range&&(!validDate(range.from)||!validDate(range.to)||range.from<'1900-01-01'||range.to>'2100-12-31'||range.to<range.from||range.to>shiftLocalDate(range.from,366)))throw Error('Выберите период импорта до одного года');
 const calendar=new ICAL.Component(ICAL.parse(raw.replace(/^\uFEFF/,'')));
 if(calendar.name!=='vcalendar')throw Error('Нужен файл VCALENDAR');
 const events=calendar.getAllSubcomponents('vevent');
 if(events.length>MAX_ROWS)throw Error('Не более 1000 событий за импорт');
 const rows:ImportRow[]=[],warnings:string[]=[];
 const zoneMap=new Map<string,InstanceType<typeof ICAL.Timezone>>();
 for(const tz of calendar.getAllSubcomponents('vtimezone')){
  const id=tz.getFirstPropertyValue('tzid');
  if(typeof id==='string')zoneMap.set(id,new ICAL.Timezone({component:tz,tzid:id}));
 }
 const time=(prop:Property|null,value:unknown=prop?.getFirstValue()):Time|null=>{
  if(!prop||!(value instanceof ICAL.Time)||value.isDate||value.year<1900||value.year>2100)return null;
  const tzid=prop.getParameter('tzid'),t=value.clone();
  if(typeof tzid==='string'){
   const zone=zoneMap.get(tzid);
   if(!zone&&tzid!=='UTC')return null;
   t.zone=zone??ICAL.Timezone.utcTimezone;
  }
  return Number.isFinite(t.toJSDate().getTime())?t:null;
 };
 const isCancelled=(event:Component)=>String(event.getFirstPropertyValue('status')??'').toUpperCase()==='CANCELLED';
 const duration=(event:Component,start:Time):number|null=>{
  const end=time(event.getFirstProperty('dtend')),d=event.getFirstPropertyValue('duration');
  const minutes=end?(end.toJSDate().getTime()-start.toJSDate().getTime())/60000:!event.hasProperty('dtend')&&d instanceof ICAL.Duration?d.toSeconds()/60:null;
  return minutes!==null&&Number.isSafeInteger(minutes)&&minutes>=1&&minutes<=1440?minutes:null;
 };
 const within=(d:Date)=>!range||(localDateKey(d)>=range.from&&localDateKey(d)<=range.to);
 const rowFor=(event:Component,start:Time,minutes:number,label:string,master?:Component):ImportRow|null=>{
  const d=start.toJSDate();
  if(!Number.isFinite(d.getTime())||d.getSeconds()!==0||minutes<1||minutes>1440)return null;
  const read=(key:string)=>String(event.getFirstPropertyValue(key)??master?.getFirstPropertyValue(key)??'');
  const data:EventInput={title:read('summary').trim(),date:localDateKey(d),time:String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'),duration:String(minutes),kind:'',status:isCancelled(event)||!!master&&isCancelled(master)?'cancelled':'scheduled',participants:'',notes:read('description')};
  return {id:'',source:label,data};
 };
 const groups=new Map<string,{event:Component;label:string}[]>();
 for(const [i,event] of events.entries()){
  const uid=String(event.getFirstPropertyValue('uid')??'').trim();
  const key=uid?'uid:'+uid:'single:'+i,list=groups.get(key)??[];
  list.push({event,label:'Событие '+(i+1)});groups.set(key,list);
 }
 let iterations=0;
 for(const group of groups.values()){
  const masters=group.filter(x=>!x.event.hasProperty('recurrence-id')),exceptions=group.filter(x=>x.event.hasProperty('recurrence-id'));
  const label=group[0].label;
  if(masters.length!==1){warnings.push(label+': неоднозначный UID или исключение без исходного события.');continue;}
  const event=masters[0].event,start=time(event.getFirstProperty('dtstart'));
  const length=start?duration(event,start):null;
  if(!start||length===null){warnings.push(label+': пропущено событие без времени, корректного окончания или известного часового пояса.');continue;}
  const recurring=event.hasProperty('rrule')||event.hasProperty('rdate')||event.hasProperty('exdate')||exceptions.length>0;
  if(!recurring){const row=rowFor(event,start,length,label);if(row)rows.push(row);else warnings.push(label+': неподдерживаемые секунды или длительность.');continue;}
  if(!range){warnings.push(label+': укажите период для повторяющихся событий.');continue;}
  const seriesRows:ImportRow[]=[];
  try{
   if(event.hasProperty('exrule')||event.getAllProperties('rrule').length>1)throw Error('неподдерживаемое правило повторения');
   const rule=event.getFirstPropertyValue('rrule');
   if(rule!==null&&rule!==undefined&&(!(rule instanceof ICAL.Recur)||!['DAILY','WEEKLY','MONTHLY','YEARLY'].includes(rule.freq)))throw Error('неподдерживаемая частота повторения');
   const excluded=new Set<number>(),overrides=new Map<number,Component>(),matched=new Set<number>(),occurrences=new Map<number,Time>();
   const key=(t:Time)=>t.toJSDate().getTime();
   for(const p of event.getAllProperties('exdate'))for(const v of p.getValues()){const t=time(p,v);if(!t)throw Error('неподдерживаемый EXDATE');excluded.add(key(t));}
   for(const x of exceptions){
    const p=x.event.getFirstProperty('recurrence-id'),t=time(p);
    if(!t||p?.getParameter('range')||overrides.has(key(t))||x.event.hasProperty('rrule')||x.event.hasProperty('rdate')||x.event.hasProperty('exdate'))throw Error('неоднозначное или неподдерживаемое исключение');
    overrides.set(key(t),x.event);
   }
   const add=(t:Time)=>{if(++iterations>MAX_ITERATIONS)throw Error('превышен лимит разворачивания повторов');occurrences.set(key(t),t);};
   add(start);
   for(const p of event.getAllProperties('rdate'))for(const v of p.getValues()){const t=time(p,v);if(!t)throw Error('неподдерживаемый RDATE');add(t);}
   if(rule instanceof ICAL.Recur){
    // Continue through original dates of moved exceptions, even when outside the selected range.
    const last=Math.max(new Date(range.to+'T23:59:59').getTime(),...overrides.keys());
    const iterator=rule.iterator(start);
    for(let i=0;;i++){
     if(i>=MAX_ITERATIONS||iterations>=MAX_ITERATIONS)throw Error('превышен лимит разворачивания повторов');
     const t=iterator.next();if(!t)break;
     if(t.year>2100||key(t)>last)break;
     add(t.clone());
    }
   }
   for(const [k,t] of [...occurrences].sort((a,b)=>a[0]-b[0])){
    const override=overrides.get(k);
    if(override){
     matched.add(k);
     // Cancelled instances are omitted; moved instances replace their original.
     if(isCancelled(override))continue;
     const moved=time(override.getFirstProperty('dtstart'));
     if(!moved)throw Error('исключение без корректного времени');
     const movedLength=override.hasProperty('dtend')||override.hasProperty('duration')?duration(override,moved):length;
     if(movedLength===null)throw Error('некорректная длительность исключения');
     if(within(moved.toJSDate())){const row=rowFor(override,moved,movedLength,label+' · исключение',event);if(!row)throw Error('некорректное исключение');seriesRows.push(row);}
    }else if(!excluded.has(k)&&within(t.toJSDate())){
     const row=rowFor(event,t,length,label+' · повтор');
     if(!row)throw Error('некорректное повторение');
     seriesRows.push(row);
    }
    if(rows.length+seriesRows.length>MAX_ROWS)throw Error('больше 1000 экземпляров; сократите период');
   }
   if([...overrides.keys()].some(k=>!matched.has(k)))throw Error('исключение не соответствует исходной серии');
   rows.push(...seriesRows.map(r=>({...r,seriesKey:label})));
  }catch(e){warnings.push(label+': серия пропущена целиком — '+(e instanceof Error?e.message:'ошибка повторения')+'.');}
 }
 if(rows.length>MAX_ROWS)throw Error('Не более 1000 экземпляров за импорт');
 return {rows:rows.sort((a,b)=>{const x=a.data as EventInput,y=b.data as EventInput;return (x.date+' '+x.time).localeCompare(y.date+' '+y.time);}).map((r,i)=>({...r,id:'ics-'+i})),warnings};
}
