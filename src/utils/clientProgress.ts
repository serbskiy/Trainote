import {exerciseIdentity} from './exerciseIdentity.ts';
import {loadUnit,type LoadUnit} from './loadUnits.ts';
import type {NoteSession} from './trainingNotes.ts';
export type Result={date:string;load:number;reps:number};
export type Track={key:string;name:string;unit:LoadUnit;points:Result[];days:number;last:string};
export type Achievement={key:string;name:string;unit:LoadUnit;date:string;before:Result;after:Result;kind:'load'|'reps';percent:number|null};
const offset=(d:string,n:number)=>new Date(Date.parse(d+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);
export function progressTracks(sessions:NoteSession[],today:string):Track[]{
 const tracks=new Map<string,Track>();
 for(const s of sessions){if(s.date>today)continue;for(const e of s.exercises){
  if(e.ambiguous)continue;const unit=loadUnit(e.unit),key=JSON.stringify([exerciseIdentity(e),unit]);
  const sets=e.setDetails?.length?e.setDetails:e.load!==null&&e.reps!==null&&e.sets!==null&&e.sets>0?[{load:e.load,reps:e.reps}]:[];
  for(const v of sets){if(!Number.isFinite(v.load)||v.load<0||!Number.isSafeInteger(v.reps)||v.reps<1)continue;
   const t=tracks.get(key)??{key,name:e.name,unit,points:[],days:0,last:''};
   t.points.push({date:s.date,load:v.load,reps:v.reps});tracks.set(key,t);
  }
 }}
 return [...tracks.values()].map(t=>({...t,points:t.points.sort((a,b)=>a.date.localeCompare(b.date)),days:new Set(t.points.map(p=>p.date)).size,last:t.points.reduce((d,p)=>p.date>d?p.date:d,'')})).sort((a,b)=>b.days-a.days||b.last.localeCompare(a.last)||a.name.localeCompare(b.name,'ru'));
}
const eligible=(u:LoadUnit)=>u!=='unspecified'&&u!=='machine';
const assisted=(u:LoadUnit)=>u==='assistance_kg'||u==='assistance_lb';
function compare(t:Track,p:Result,previous:Result[]):Achievement|null{
 if(!eligible(t.unit))return null;
 const matches=previous.filter(q=>q.reps===p.reps);
 const prior=matches.reduce<Result|null>((a,b)=>!a||(assisted(t.unit)?b.load<a.load:b.load>a.load)?b:a,null);
 if(t.unit!=='bodyweight'&&prior&&(assisted(t.unit)?p.load<prior.load:p.load>prior.load))return {key:t.key,name:t.name,unit:t.unit,date:p.date,before:prior,after:p,kind:'load',percent:!assisted(t.unit)&&prior.load>0?(p.load/prior.load-1)*100:null};
 const equal=previous.filter(q=>q.load===p.load).reduce<Result|null>((a,b)=>!a||b.reps>a.reps?b:a,null);
 if(equal&&p.reps>equal.reps)return {key:t.key,name:t.name,unit:t.unit,date:p.date,before:equal,after:p,kind:'reps',percent:(p.reps/equal.reps-1)*100};
 return null;
}
export function progressAchievements(tracks:Track[],today:string){
 const start=offset(today,-6),previousStart=offset(today,-13),records:Achievement[]=[],weekly:Achievement[]=[];
 let comparable=0;
 for(const t of tracks){
  const current=t.points.filter(p=>p.date>=start&&p.date<=today),priorWeek=t.points.filter(p=>p.date>=previousStart&&p.date<start);
  if(eligible(t.unit)&&current.some(p=>priorWeek.some(q=>p.reps===q.reps&&t.unit!=='bodyweight'||p.load===q.load)))comparable++;
  // One achievement per exercise/unit in each view; repeated same-day sets do not inflate totals.
  const better=(a:Achievement,b:Achievement)=>a.date.localeCompare(b.date)||(a.percent??0)-(b.percent??0);
  let record:Achievement|null=null,week:Achievement|null=null;
  for(const p of current){
   const rec=compare(t,p,t.points.filter(q=>q.date<p.date)),w=compare(t,p,priorWeek);
   if(rec&&(!record||better(rec,record)>0))record=rec;
   if(w&&(!week||better(w,week)>0))week=w;
  }
  if(record)records.push(record);if(week)weekly.push(week);
 }
 return {records:records.sort((a,b)=>b.date.localeCompare(a.date)),weekly:weekly.sort((a,b)=>(b.percent??0)-(a.percent??0)),comparable};
}
export function trackSeries(t:Track,from:string,metric:'load'|'reps',reps:number,load:number){
 const points=new Map<string,Result>();
 for(const p of t.points){if(p.date<from||(metric==='load'?p.reps!==reps:p.load!==load))continue;
  const old=points.get(p.date);
  if(!old||(metric==='reps'?p.reps>old.reps:assisted(t.unit)?p.load<old.load:p.load>old.load))points.set(p.date,p);
 }
 return [...points.values()].sort((a,b)=>a.date.localeCompare(b.date));
}

export type Trend={track:Track;metric:'load'|'reps';reference:number;before:Result;after:Result;percent:number|null;direction:-1|0|1;series:Result[]};
// Compare the best result in each equally long window using a single shared reference.
// Select the reference by coverage, not by the size of the gain/loss.
export function progressTrends(tracks:Track[],today:string,days:number):Trend[]{
 const start=offset(today,1-days),prev=offset(start,-days),out:Trend[]=[];
 for(const track of tracks){
  if(!eligible(track.unit))continue;
  const recent=track.points.filter(p=>p.date>=start&&p.date<=today),prior=track.points.filter(p=>p.date>=prev&&p.date<start);
  if(!recent.length||!prior.length)continue;
  const metrics:('load'|'reps')[]=track.unit==='bodyweight'?['reps']:['load','reps'];
  for(const metric of metrics){
   const key=(p:Result)=>metric==='load'?p.reps:p.load;
   const val=(p:Result)=>metric==='load'?p.load:p.reps;
   const sign=metric==='load'&&assisted(track.unit)?-1:1;
   const candidates=[...new Set(recent.map(key))].filter(k=>prior.some(p=>key(p)===k)).map(k=>({k,coverage:new Set([...recent,...prior].filter(p=>key(p)===k).map(p=>p.date)).size})).sort((a,b)=>b.coverage-a.coverage||a.k-b.k);
   if(!candidates.length)continue;
   const reference=candidates[0].k,best=(rows:Result[])=>rows.filter(p=>key(p)===reference).reduce((a,b)=>sign*val(b)>sign*val(a)||val(b)===val(a)&&b.date>a.date?b:a);
   const before=best(prior),after=best(recent),delta=sign*(val(after)-val(before)),direction=Math.sign(delta) as -1|0|1;
   const percent=val(before)>0&&sign===1?delta/val(before)*100:null;
   out.push({track,metric,reference,before,after,percent,direction,series:trackSeries(track,prev,metric,reference,reference)});break;
  }
 }
 return out.sort((a,b)=>Number(b.direction!==0)-Number(a.direction!==0)||Math.abs(b.percent??0)-Math.abs(a.percent??0)||b.track.days-a.track.days||a.track.name.localeCompare(b.track.name,'ru'));
}
