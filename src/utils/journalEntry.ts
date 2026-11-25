import {validDate} from './schedule.ts';
import type {NoteExercise,NoteSession} from './trainingNotes.ts';
export type ExerciseInput={name:string;load:string;sets:string;reps:string;raw:string};
export function exerciseInput(e?:NoteExercise):ExerciseInput{
 return e?{name:e.name,load:e.load===null?'':String(e.load),sets:e.sets===null?'':String(e.sets),reps:e.reps===null?'':String(e.reps),raw:e.raw}:{name:'',load:'',sets:'',reps:'',raw:''};
}
export function makeSession(date:string,title:string,rows:ExerciseInput[]):NoteSession{
 if(!validDate(date))throw Error('Введите дату ГГГГ-ММ-ДД');
 if(!title.trim())throw Error('Введите название тренировки');
 if(!rows.length||rows.length>100)throw Error('Добавьте от 1 до 100 упражнений');
 const exercises=rows.map((e,i)=>{
  const name=e.name.trim(),raw=e.raw.trim();
  if(!name)throw Error('Упражнение '+(i+1)+': введите название');
  const fields=[e.load,e.sets,e.reps].map(x=>x.trim());
  if(fields.every(x=>!x)){
   if(!raw)throw Error('Упражнение '+(i+1)+': укажите нагрузку, подходы и повторы либо исходную запись');
   return {name,raw,load:null,sets:null,reps:null,ambiguous:true};
  }
  const load=Number(fields[0].replace(',','.')),sets=Number(fields[1]),reps=Number(fields[2]);
  if(fields.some(x=>!x)||!Number.isFinite(load)||load<0||!Number.isSafeInteger(sets)||sets<1||!Number.isSafeInteger(reps)||reps<1)throw Error('Упражнение '+(i+1)+': проверьте нагрузку, подходы и повторы');
  return {name,raw:raw||name+' '+load+' × '+sets+' × '+reps,load,sets,reps,ambiguous:false};
 });
 return {date,title:title.trim(),exercises};
}
export type ProgressPoint={date:string;load:number;sets:number;reps:number};
export function exerciseSeries(sessions:NoteSession[],name:string):ProgressPoint[]{
 const key=name.trim().toLocaleLowerCase('ru-RU');
 const map=new Map<string,ProgressPoint>();
 for(const s of sessions)for(const e of s.exercises){
  if(e.ambiguous||e.name.trim().toLocaleLowerCase('ru-RU')!==key||e.load===null||e.sets===null||e.reps===null)continue;
  const prior=map.get(s.date);
  if(!prior||prior.load<e.load)map.set(s.date,{date:s.date,load:e.load,sets:e.sets,reps:e.reps});
 }
 return [...map.values()].sort((a,b)=>a.date.localeCompare(b.date));
}
