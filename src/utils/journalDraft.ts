import type {ExerciseInput} from './journalEntry.ts';
import {validCatalogId} from './exerciseIdentity.ts';
import {isLoadUnit} from './loadUnits.ts';
export type JournalDraft={date:string;title:string;rows:ExerciseInput[]};
const record=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x);
const text=(x:unknown,max:number):x is string=>typeof x==='string'&&x.length<=max;
// Drafts can contain incomplete numeric fields and dates. Never treat a draft as a saved session.
export function parseJournalDraft(raw:string):JournalDraft{
 if(raw.length>500000)throw Error('Черновик слишком большой');
 const d:unknown=JSON.parse(raw);
 if(!record(d)||!text(d.date,32)||!text(d.title,200)||!Array.isArray(d.rows)||!d.rows.length||d.rows.length>100)throw Error('Некорректный черновик');
 const rows=d.rows.map((r):ExerciseInput=>{
  if(!record(r)||!text(r.name,200)||!text(r.raw,2000)||!text(r.load,32)||!text(r.sets,32)||!text(r.reps,32)||r.unit!==undefined&&!isLoadUnit(r.unit)||r.catalogId!==undefined&&!validCatalogId(r.catalogId))throw Error('Некорректное упражнение черновика');
  const row:ExerciseInput={name:r.name,raw:r.raw,load:r.load,sets:r.sets,reps:r.reps,...(validCatalogId(r.catalogId)?{catalogId:r.catalogId}:{}),...(isLoadUnit(r.unit)?{unit:r.unit}:{})};
  if(r.setDetails!==undefined){
   if(!Array.isArray(r.setDetails)||!r.setDetails.length||r.setDetails.length>100)throw Error('Некорректные подходы черновика');
   row.setDetails=r.setDetails.map(x=>{if(!record(x)||!text(x.load,32)||!text(x.reps,32))throw Error('Некорректный подход черновика');return {load:x.load,reps:x.reps};});
  }
  return row;
 });
 return {date:d.date,title:d.title,rows};
}
export function hasDraftContent(d:JournalDraft){return d.title!=='Тренировка'||d.rows.length>1||d.rows.some(r=>r.unit&&r.unit!=='unspecified'||r.name.trim()||r.raw.trim()||r.load.trim()||r.sets.trim()||r.reps.trim()||r.setDetails?.some(x=>x.load.trim()||x.reps.trim()));}
