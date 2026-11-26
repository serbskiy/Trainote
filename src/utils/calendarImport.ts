import ICAL from 'ical.js';
import {localDateKey} from './calendarDate.ts';
import type {ImportRow,EventInput} from './importData.ts';
export type CalendarImport={rows:ImportRow[];warnings:string[]};
export function calendarRows(raw:string):CalendarImport{
 if(raw.length>300000||raw.includes('\u0000'))throw Error('Некорректный ICS или превышен размер 300 тыс. символов');
 const calendar=new ICAL.Component(ICAL.parse(raw.replace(/^\uFEFF/,'')));
 if(calendar.name!=='vcalendar')throw Error('Нужен файл VCALENDAR');
 const events=calendar.getAllSubcomponents('vevent');
 if(events.length>1000)throw Error('Не более 1000 событий за импорт');
 const rows:ImportRow[]=[],warnings:string[]=[];
 const zoneMap=new Map<string,InstanceType<typeof ICAL.Timezone>>();
 for(const tz of calendar.getAllSubcomponents('vtimezone')){
  const id=tz.getFirstPropertyValue('tzid');
  if(typeof id==='string')zoneMap.set(id,new ICAL.Timezone({component:tz,tzid:id}));
 }
 const date=(prop:InstanceType<typeof ICAL.Property>|null):Date|null=>{
  if(!prop)return null;
  const value=prop.getFirstValue();
  if(!(value instanceof ICAL.Time)||value.isDate||value.year<1900||value.year>2100)return null;
  const tzid=prop.getParameter('tzid');
  if(typeof tzid==='string'){
   const zone=zoneMap.get(tzid);
   if(!zone&&tzid!=='UTC')return null;
   if(zone||tzid==='UTC'){const t=value.clone();t.zone=zone??ICAL.Timezone.utcTimezone;return t.toJSDate();}
  }
  return value.toJSDate();
 };
 for(const [i,event] of events.entries()){
  const title=String(event.getFirstPropertyValue('summary')??'').trim(),label='Событие '+(i+1);
  if(event.hasProperty('rrule')||event.hasProperty('rdate')||event.hasProperty('recurrence-id')||event.hasProperty('exdate')){warnings.push(label+': повторения пока не импортируются; экспортируйте отдельные экземпляры.');continue;}
  const start=date(event.getFirstProperty('dtstart'));
  let end=date(event.getFirstProperty('dtend'));
  const duration=event.getFirstPropertyValue('duration');
  if(!end&&!event.hasProperty('dtend')&&start&&duration instanceof ICAL.Duration)end=new Date(start.getTime()+duration.toSeconds()*1000);
  if(!start||!end||!Number.isFinite(start.getTime())||!Number.isFinite(end.getTime())){warnings.push(label+': пропущено событие без времени, окончания или известного часового пояса.');continue;}
  const minutes=(end.getTime()-start.getTime())/60000;
  if(!Number.isSafeInteger(minutes)||minutes<1||minutes>1440||start.getSeconds()!==0){warnings.push(label+': неподдерживаемая длительность или секунды.');continue;}
  const time=String(start.getHours()).padStart(2,'0')+':'+String(start.getMinutes()).padStart(2,'0');
  const data:EventInput={title,date:localDateKey(start),time,duration:String(minutes),kind:'',status:String(event.getFirstPropertyValue('status')??'').toUpperCase()==='CANCELLED'?'cancelled':'scheduled',participants:'',notes:String(event.getFirstPropertyValue('description')??'')};
  rows.push({id:'ics-'+i,source:label,data});
 }
 return {rows,warnings};
}
