import type {ExerciseInput} from './journalEntry.ts';
export type TemplateExercise={name:string;sets:string;reps:string;individualReps?:string[]};
export function templateFromRows(rows:ExerciseInput[]):TemplateExercise[]{
 return validateTemplateRows(rows.map(r=>({name:r.name.trim(),sets:r.setDetails?'':r.sets.trim(),reps:r.setDetails?'':r.reps.trim(),...(r.setDetails?{individualReps:r.setDetails.map(s=>s.reps.trim())}:{})})));
}
const count=(s:unknown,max:number)=>typeof s==='string'&&/^\d+$/.test(s)&&Number.isSafeInteger(Number(s))&&Number(s)>0&&Number(s)<=max;
export function validateTemplateRows(value:unknown):TemplateExercise[]{
 if(!Array.isArray(value)||!value.length||value.length>100)throw Error('Добавьте от 1 до 100 упражнений в шаблон');
 return value.map((r,i)=>{
  if(!r||typeof r!=='object'||Array.isArray(r)||typeof r.name!=='string'||!r.name.trim()||r.name.length>200||Object.keys(r).some(k=>!['name','sets','reps','individualReps'].includes(k)))throw Error('Упражнение '+(i+1)+': проверьте название');
  if(r.individualReps!==undefined){
   if(r.sets!==''||r.reps!==''||!Array.isArray(r.individualReps)||!r.individualReps.length||r.individualReps.length>100||!r.individualReps.every((n:unknown)=>count(n,10000)))throw Error('Упражнение '+(i+1)+': проверьте повторы подходов');
   return {name:r.name.trim(),sets:'',reps:'',individualReps:[...r.individualReps]};
  }
  if(!count(r.sets,100)||!count(r.reps,10000))throw Error('Упражнение '+(i+1)+': укажите подходы и повторы');
  return {name:r.name.trim(),sets:r.sets,reps:r.reps};
 });
}
export function parseTemplate(raw:string){if(raw.length>200000)throw Error('Слишком большой шаблон');return validateTemplateRows(JSON.parse(raw));}
export function rowsFromTemplate(rows:TemplateExercise[]):ExerciseInput[]{
 return validateTemplateRows(rows).map(r=>({name:r.name,load:'',sets:r.sets,reps:r.reps,raw:'',...(r.individualReps?{setDetails:r.individualReps.map(reps=>({load:'',reps}))}:{})}));
}
export function templateName(name:string){const n=name.trim();if(!n||n.length>100)throw Error('Название шаблона: от 1 до 100 символов');return n;}
