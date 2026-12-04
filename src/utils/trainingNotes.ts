import {loadUnit,isLoadUnit,type LoadUnit} from './loadUnits.ts';
import {validDate} from './schedule.ts';
import {validCatalogId} from './exerciseIdentity.ts';
export type NoteSet={load:number;reps:number};
export type NoteExercise={raw:string;name:string;load:number|null;sets:number|null;reps:number|null;ambiguous:boolean;catalogId?:string;unit?:LoadUnit;setDetails?:NoteSet[]};
export type NoteSession={date:string;title:string;exercises:NoteExercise[]};
export type ParsedNote={clientHint:string;sessions:NoteSession[];errors:string[]};
export function parseExercise(raw:string,confirmedOrder:boolean):NoteExercise{
 const line=raw.trim();
 const triple=line.match(/^(.*?)\s+(\d+(?:[.,]\d+)?)(?:\s*(кг|kg|lb|lbs|фунт(?:ов|а)?))?\s*[*×xх]\s*(\d+)\s*[*×xх]\s*(\d+)\s*$/iu);
 if(triple&&confirmedOrder){
  const load=Number(triple[2].replace(',','.')),sets=Number(triple[4]),reps=Number(triple[5]),unit:LoadUnit=triple[3]?/^(кг|kg)$/i.test(triple[3])?'kg':'lb':'unspecified';
  if(triple[1].trim()&&Number.isFinite(load)&&load>=0&&Number.isSafeInteger(sets)&&sets>0&&Number.isSafeInteger(reps)&&reps>0)return {raw:line,name:triple[1].trim(),load,sets,reps,ambiguous:false,...(unit!=='unspecified'?{unit}:{})};
 }
 return {raw:line,name:triple?.[1]?.trim()||line,load:null,sets:null,reps:null,ambiguous:true};
}
export function parseTrainingNote(source:string,confirmedOrder=true):ParsedNote{
 if(source.length>100000)throw new Error('Слишком длинная заметка. Разделите её на части.');
 const result:ParsedNote={clientHint:'',sessions:[],errors:[]};
 let current:NoteSession|null=null;
 for(const [i,value] of source.replace(/^\uFEFF/,'').split(/\r?\n/).entries()){
  const line=value.trim();if(!line)continue;
  const header=line.match(/^(.*?)\s*(\d{1,2})[./-](\d{1,2})[./-](\d{4}|\d{2})\s*:?\s*$/u);
  if(header){
   const year=header[4].length===2?'20'+header[4]:header[4];
   const date=year+'-'+header[3].padStart(2,'0')+'-'+header[2].padStart(2,'0');
   if(!validDate(date)){result.errors.push('Строка '+(i+1)+': неверная дата');current=null;continue;}
   current={date,title:header[1].trim().replace(/[:–—-]\s*$/,'')||'Тренировка',exercises:[]};
   result.sessions.push(current);continue;
  }
  if(!current&&!result.sessions.length&&!result.clientHint&&/^[^:\d]+:\s*$/.test(line)){result.clientHint=line.replace(/:\s*$/,'').trim();continue;}
  if(!current){result.errors.push('Строка '+(i+1)+': укажите дату тренировки перед записью');continue;}
  // A second named section might belong to another client. Do not silently assign it.
  if(/^[^:\d]+:\s*$/.test(line)){result.errors.push('Строка '+(i+1)+': отдельный раздел или другой клиент; разделите заметку');current=null;continue;}
  current.exercises.push(parseExercise(line,confirmedOrder));
 }
 if(!result.sessions.length)result.errors.push('Не найдены тренировки с датами. Например: Фулл-бади 25.11.26:');
 for(const s of result.sessions)if(!s.exercises.length)result.errors.push(s.date+': нет строк тренировки');
 return result;
}
export function sessionFingerprint(s:NoteSession){
 return JSON.stringify([s.date,s.title.trim().toLowerCase(),s.exercises.map(e=>{const raw=e.raw.trim().replace(/\s+/g,' ').toLowerCase();const unit=loadUnit(e.unit);
  if(e.setDetails?.length)return unit==='unspecified'?[raw,e.name.trim().toLowerCase(),e.setDetails.map(x=>[x.load,x.reps])]:[raw,e.name.trim().toLowerCase(),e.setDetails.map(x=>[x.load,x.reps]),unit];
  // Preserve old note fingerprints when text encodes the same numeric values.
  if(e.ambiguous)return raw;
  const parsed=parseExercise(e.raw,true);
  if(!parsed.ambiguous&&parsed.name.trim().toLowerCase()===e.name.trim().toLowerCase()&&parsed.load===e.load&&parsed.sets===e.sets&&parsed.reps===e.reps&&loadUnit(parsed.unit)===unit)return raw;
  return [raw,e.name.trim().toLowerCase(),e.load,e.sets,e.reps,unit];})]);
}


// Preview editing is deliberate: source text remains unchanged until the user
// edits it again, and no empty/invalid session can reach the import transaction.
export function validateNotePreview(sessions:NoteSession[]):string[]{
 const errors:string[]=[];
 if(!sessions.length)errors.push('Добавьте хотя бы одну тренировку');
 sessions.forEach((s,i)=>{
  const prefix='Тренировка '+(i+1)+': ';
  if(!validDate(s.date))errors.push(prefix+'проверьте дату');
  if(!s.title.trim())errors.push(prefix+'введите название');
  if(!s.exercises.length)errors.push(prefix+'добавьте упражнения');
  if(s.exercises.some(e=>!e.raw.trim()||!e.name.trim()))errors.push(prefix+'есть пустые упражнения');
  for(const [j,e] of s.exercises.entries()){
   const validLoad=(v:unknown)=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&(e.unit!=='bodyweight'||v===0);
   const positive=(v:unknown)=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=1;
   const details=e.setDetails;
   const invalidIdentity=e.unit!==undefined&&!isLoadUnit(e.unit)||e.catalogId!==undefined&&!validCatalogId(e.catalogId);
   const invalidNumbers=typeof e.ambiguous!=='boolean'||(e.ambiguous?(e.load!==null||e.sets!==null||e.reps!==null||details!==undefined):details!==undefined?(!Array.isArray(details)||!details.length||details.length>100||e.sets!==details.length||e.load!==null||e.reps!==null||details.some(x=>!validLoad(x.load)||!positive(x.reps))):!validLoad(e.load)||!positive(e.sets)||!positive(e.reps));
   if(invalidIdentity||invalidNumbers)errors.push(prefix+'упражнение '+(j+1)+': неверная нагрузка, единицы или подходы');
  }
 });
 return errors;
}
