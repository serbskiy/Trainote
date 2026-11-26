import {loadUnit,betterLoad,LOAD_LABELS,type LoadUnit} from './loadUnits.ts';
import {matchesExercise,validCatalogId} from './exerciseIdentity.ts';
import {validDate} from './schedule.ts';
import type {NoteExercise,NoteSession,NoteSet} from './trainingNotes.ts';
export const MAX_INDIVIDUAL_SETS=100;
export type SetInput={load:string;reps:string};
export type ExerciseInput={name:string;load:string;sets:string;reps:string;raw:string;catalogId?:string;unit?:LoadUnit;setDetails?:SetInput[]};
export function exerciseInput(e?:NoteExercise):ExerciseInput{
 return e?{name:e.name,load:e.load===null?'':String(e.load),sets:e.sets===null?'':String(e.sets),reps:e.reps===null?'':String(e.reps),raw:e.raw,...(validCatalogId(e.catalogId)?{catalogId:e.catalogId}:{}),unit:loadUnit(e.unit),...(e.setDetails?.length?{setDetails:e.setDetails.map(x=>({load:String(x.load),reps:String(x.reps)}))}:{})}:{name:'',load:'',sets:'',reps:'',raw:''};
}
export function expandSets(e:ExerciseInput):SetInput[]{
 const count=e.sets.trim()?Number(e.sets):1;
 if(!Number.isSafeInteger(count)||count<1||count>MAX_INDIVIDUAL_SETS)throw Error('Для отдельных подходов укажите количество от 1 до '+MAX_INDIVIDUAL_SETS);
 return Array.from({length:count},()=>({load:e.load,reps:e.reps}));
}
export function makeSession(date:string,title:string,rows:ExerciseInput[]):NoteSession{
 if(!validDate(date))throw Error('Введите дату ГГГГ-ММ-ДД');
 if(!title.trim())throw Error('Введите название тренировки');
 if(!rows.length||rows.length>100)throw Error('Добавьте от 1 до 100 упражнений');
 const exercises=rows.map((e,i):NoteExercise=>{
  const name=e.name.trim(),raw=e.raw.trim(),unit=loadUnit(e.unit),prefix='Упражнение '+(i+1)+': ';
  const identity=validCatalogId(e.catalogId)?{catalogId:e.catalogId}:{};
  if(!name)throw Error(prefix+'введите название');
  if(e.setDetails!==undefined){
   if(!e.setDetails.length||e.setDetails.length>MAX_INDIVIDUAL_SETS)throw Error(prefix+'добавьте от 1 до '+MAX_INDIVIDUAL_SETS+' подходов');
   const setDetails:NoteSet[]=e.setDetails.map((x,j)=>{
    const weight=unit==='bodyweight'?'0':x.load.trim(),repetitions=x.reps.trim(),load=Number(weight.replace(',','.')),reps=Number(repetitions);
    if(!weight||!repetitions||!Number.isFinite(load)||load<0||!Number.isSafeInteger(reps)||reps<1)throw Error(prefix+'проверьте нагрузку и повторы в подходе '+(j+1));
    return {load,reps};
   });
   return {name,...identity,raw:raw||name,load:null,sets:setDetails.length,reps:null,ambiguous:false,unit,setDetails};
  }
  const fields=[unit==='bodyweight'?'0':e.load,e.sets,e.reps].map(x=>x.trim());
  if(fields.every(x=>!x)){
   if(!raw)throw Error(prefix+'укажите нагрузку, подходы и повторы либо исходную запись');
   return {name,...identity,raw,load:null,sets:null,reps:null,ambiguous:true,unit};
  }
  const load=Number(fields[0].replace(',','.')),sets=Number(fields[1]),reps=Number(fields[2]);
  if(fields.some(x=>!x)||!Number.isFinite(load)||load<0||!Number.isSafeInteger(sets)||sets<1||!Number.isSafeInteger(reps)||reps<1)throw Error(prefix+'проверьте нагрузку, подходы и повторы');
  return {name,...identity,raw:raw||name+' '+load+(unit==='kg'?' кг':unit==='lb'?' lb':unit==='unspecified'?'':' ('+LOAD_LABELS[unit]+')')+' × '+sets+' × '+reps,load,sets,reps,ambiguous:false,unit};
 });
 return {date,title:title.trim(),exercises};
}
export type ProgressPoint={date:string;load:number;sets:number;reps:number};
export function bestRecordedSet(e:NoteExercise):Omit<ProgressPoint,'date'>|null{
 if(e.ambiguous)return null;
 if(e.setDetails?.length){
  const unit=loadUnit(e.unit);
  const best=e.setDetails.reduce((a,b)=>betterLoad(unit,b.load,a.load)||(b.load===a.load&&b.reps>a.reps)?b:a);
  return {load:best.load,reps:best.reps,sets:e.setDetails.filter(s=>s.load===best.load&&s.reps===best.reps).length};
 }
 return e.load===null||e.sets===null||e.reps===null?null:{load:e.load,sets:e.sets,reps:e.reps};
}
export function exerciseSeries(sessions:NoteSession[],name:string|{key:string},unit:LoadUnit='unspecified'):ProgressPoint[]{
 const map=new Map<string,ProgressPoint>();
 for(const s of sessions)for(const e of s.exercises){
  if(!matchesExercise(e,name)||loadUnit(e.unit)!==unit)continue;
  const best=bestRecordedSet(e);
  if(!best)continue;
  const prior=map.get(s.date);
  if(!prior||betterLoad(unit,best.load,prior.load)||(prior.load===best.load&&prior.reps<best.reps))map.set(s.date,{date:s.date,...best});
 }
 return [...map.values()].sort((a,b)=>a.date.localeCompare(b.date));
}


// Copy into a new draft; never retain the original date or overwrite the source.
// For numeric entries the original raw line may contain stale loads; regenerate it on save.
export function copySessionDraft(session:NoteSession){
 return {title:session.title,rows:session.exercises.map(e=>({...exerciseInput(e),raw:e.ambiguous?e.raw:''}))};
}
export type DailyVolume={date:string;sets:number;reps:number;volume:number};
export function exerciseVolumeSeries(sessions:NoteSession[],name:string|{key:string},unit:LoadUnit='unspecified'):DailyVolume[]{
 const map=new Map<string,DailyVolume>();
 for(const s of sessions)for(const e of s.exercises){
  if(e.ambiguous||!matchesExercise(e,name)||loadUnit(e.unit)!==unit)continue;
  const value=e.setDetails?.length?e.setDetails.reduce((sum,x)=>({sets:sum.sets+1,reps:sum.reps+x.reps,volume:sum.volume+x.load*x.reps}),{sets:0,reps:0,volume:0}):e.load!==null&&e.sets!==null&&e.reps!==null?{sets:e.sets,reps:e.sets*e.reps,volume:e.load*e.sets*e.reps}:null;
  if(!value||!Number.isFinite(value.volume)||!Number.isSafeInteger(value.reps)||!Number.isSafeInteger(value.sets))continue;
  const prior=map.get(s.date)??{date:s.date,sets:0,reps:0,volume:0};
  map.set(s.date,{date:s.date,sets:prior.sets+value.sets,reps:prior.reps+value.reps,volume:prior.volume+value.volume});
 }
 return [...map.values()].sort((a,b)=>a.date.localeCompare(b.date));
}
