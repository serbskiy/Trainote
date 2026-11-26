import {validDate} from './schedule.ts';
export function shiftLocalDate(date:string,days:number){
 if(!validDate(date))throw new Error('Некорректная дата');
 const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10);
}
export function monthDays(date:string){
 const first=date.slice(0,7)+'-01';
 const d=new Date(first+'T12:00:00Z');
 const offset=(d.getUTCDay()+6)%7;
 const start=shiftLocalDate(first,-offset);
 return Array.from({length:42},(_,i)=>shiftLocalDate(start,i));
}
export function moveMonth(date:string,delta:number){
 const d=new Date(date.slice(0,7)+'-01T12:00:00Z');d.setUTCMonth(d.getUTCMonth()+delta);return d.toISOString().slice(0,10);
}
export function weeklyDates(date:string,count:number){
 if(!validDate(date)||!Number.isSafeInteger(count)||count<1||count>12)throw new Error('Количество недель от 1 до 12');
 return Array.from({length:count},(_,i)=>shiftLocalDate(date,i*7));
}

export type RepeatPattern={interval:number;weekdays:number[];until:string};
export function recurringDates(start:string,pattern:RepeatPattern){
 if(!validDate(start)||!validDate(pattern.until)||pattern.until<start||pattern.until>shiftLocalDate(start,366))throw Error('Укажите окончание серии в пределах года');
 if(!Number.isSafeInteger(pattern.interval)||pattern.interval<1||pattern.interval>4)throw Error('Интервал от 1 до 4 недель');
 const days=new Set(pattern.weekdays);
 if(!days.size||days.size!==pattern.weekdays.length||[...days].some(d=>!Number.isInteger(d)||d<0||d>6))throw Error('Выберите дни недели');
 const first=new Date(start+'T12:00:00Z'),monday=shiftLocalDate(start,-((first.getUTCDay()+6)%7)),dates:string[]=[];
 for(let offset=0;offset<=372;offset++){
  const date=shiftLocalDate(monday,offset);
  if(date>pattern.until)break;
  if(date>=start&&Math.floor(offset/7)%pattern.interval===0&&days.has(offset%7))dates.push(date);
 }
 if(!dates.length)throw Error('В выбранном периоде нет занятий');
 if(dates.length>120)throw Error('Не больше 120 занятий за одну серию');
 return dates;
}
