import {validDate} from './schedule.ts';
import {shiftLocalDate} from './calendarViews.ts';
export type RegularityDay={date:string;state:'active'|'rest'|'missed'|'pending'};
export type RegularityInput={from:string;today:string;activeDates:readonly string[];plannedDates:readonly string[]};
// Candidate policy for a future approved UI. Activity evidence must come from
// explicit recorded work, not app launch or automatic calendar completion.
// No plan on a day means neutral/rest; today is never marked missed before it ends.
// Counts active days, not elapsed calendar days; rest days preserve the streak.
export function regularityModel({from,today,activeDates,plannedDates}:RegularityInput){
 if(!validDate(from)||!validDate(today)||from>today)throw Error('Некорректный период регулярности');
 const length=(Date.parse(today+'T00:00:00Z')-Date.parse(from+'T00:00:00Z'))/86400000+1;
 if(length>3660)throw Error('Период регулярности не более 3660 дней');
 const active=new Set(activeDates),planned=new Set(plannedDates),days:RegularityDay[]=[];
 let current=0,best=0,total=0;
 for(let i=0;i<length;i++){
  const date=shiftLocalDate(from,i);
  const state=active.has(date)?'active':planned.has(date)?date===today?'pending':'missed':'rest';
  days.push({date,state});
  if(state==='active'){current++;total++;best=Math.max(best,current);}
  else if(state==='missed')current=0;
 }
 return {days,current,best,total,planned:days.filter(d=>planned.has(d.date)).length};
}
