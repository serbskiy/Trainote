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
