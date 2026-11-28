import {isLoadUnit,loadUnit,type LoadUnit} from './loadUnits.ts';
import {validCatalogId} from './exerciseIdentity.ts';
import type {ExerciseInput} from './journalEntry.ts';
export type TemplateExercise={name:string;sets:string;reps:string;individualReps?:string[];unit?:LoadUnit;catalogId?:string};
export function templateFromRows(rows:ExerciseInput[]):TemplateExercise[]{
 return validateTemplateRows(rows.map(r=>({name:r.name.trim(),...(validCatalogId(r.catalogId)?{catalogId:r.catalogId}:{}),...(loadUnit(r.unit)!=='unspecified'?{unit:loadUnit(r.unit)}:{}),sets:r.setDetails?'':r.sets.trim(),reps:r.setDetails?'':r.reps.trim(),...(r.setDetails?{individualReps:r.setDetails.map(s=>s.reps.trim())}:{})})));
}
const count=(s:unknown,max:number)=>typeof s==='string'&&/^\d+$/.test(s)&&Number.isSafeInteger(Number(s))&&Number(s)>0&&Number(s)<=max;
export function validateTemplateRows(value:unknown):TemplateExercise[]{
 if(!Array.isArray(value)||!value.length||value.length>100)throw Error('Добавьте от 1 до 100 упражнений в шаблон');
 return value.map((r,i)=>{
  if(!r||typeof r!=='object'||Array.isArray(r)||typeof r.name!=='string'||!r.name.trim()||r.name.length>200||Object.keys(r).some(k=>!['name','sets','reps','individualReps','unit','catalogId'].includes(k)))throw Error('Упражнение '+(i+1)+': проверьте название');
  if(r.catalogId!==undefined&&!validCatalogId(r.catalogId))throw Error('Некорректная связь упражнения');
  if(r.unit!==undefined&&!isLoadUnit(r.unit))throw Error('Упражнение '+(i+1)+': проверьте единицы нагрузки');
  const units=r.unit!==undefined?{unit:r.unit as LoadUnit}:{};
  const identity=validCatalogId(r.catalogId)?{catalogId:r.catalogId}:{};
  if(r.individualReps!==undefined){
   if(r.sets!==''||r.reps!==''||!Array.isArray(r.individualReps)||!r.individualReps.length||r.individualReps.length>100||!r.individualReps.every((n:unknown)=>count(n,10000)))throw Error('Упражнение '+(i+1)+': проверьте повторы подходов');
   return {name:r.name.trim(),...identity,...units,sets:'',reps:'',individualReps:[...r.individualReps]};
  }
  if(!count(r.sets,100)||!count(r.reps,10000))throw Error('Упражнение '+(i+1)+': укажите подходы и повторы');
  return {name:r.name.trim(),...identity,...units,sets:r.sets,reps:r.reps};
 });
}
export function parseTemplate(raw:string){if(raw.length>200000)throw Error('Слишком большой шаблон');return validateTemplateRows(JSON.parse(raw));}
export function rowsFromTemplate(rows:TemplateExercise[]):ExerciseInput[]{
 return validateTemplateRows(rows).map(r=>({name:r.name,...(validCatalogId(r.catalogId)?{catalogId:r.catalogId}:{}),...(r.unit?{unit:r.unit}:{}),load:'',sets:r.sets,reps:r.reps,raw:'',...(r.individualReps?{setDetails:r.individualReps.map(reps=>({load:'',reps}))}:{})}));
}
export function templateName(name:string){const n=name.trim();if(!n||n.length>100)throw Error('Название шаблона: от 1 до 100 символов');return n;}

// Keep the existing four-column storage and archive layout. Legacy arrays are shared;
 // versioned payloads carry explicit client scope. Old readers reject personal payloads
 // rather than silently treating them as shared.
export type StoredTemplate={clientId:string|null;rows:TemplateExercise[]};
export function parseStoredTemplate(raw:string):StoredTemplate{
 if(raw.length>200000)throw Error('Слишком большой шаблон');
 const v:unknown=JSON.parse(raw);
 if(Array.isArray(v))return {clientId:null,rows:validateTemplateRows(v)};
 if(!v||typeof v!=='object'||Object.keys(v).sort().join(',')!=='clientId,rows,version')throw Error('Некорректный формат шаблона');
 const p=v as {version:unknown;clientId:unknown;rows:unknown};
 if(p.version!==1||typeof p.clientId!=='string'||!p.clientId.trim()||p.clientId.length>200)throw Error('Некорректный подопечный шаблона');
 return {clientId:p.clientId,rows:validateTemplateRows(p.rows)};
}
export function encodeStoredTemplate(clientId:string|null,rows:TemplateExercise[]){
 const validated=validateTemplateRows(rows);
 const raw=JSON.stringify(clientId===null?validated:{version:1,clientId,rows:validated});
 parseStoredTemplate(raw);return raw;
}
export function templateVisibleTo(template:StoredTemplate,clientId:string|null){return template.clientId===null||template.clientId===clientId;}
