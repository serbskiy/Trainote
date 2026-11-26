import {EXERCISES,type CatalogExercise} from '../data/exerciseCatalog.ts';
import {SOURCE_EXERCISES} from '../data/freeExerciseCatalog.ts';
export const normalizeExercise=(text:string)=>text.toLowerCase().replace(/ё/g,'е').replace(/[_-]/g,' ').trim().replace(/\s+/g,' ');
const localizedIds=new Set(EXERCISES.map(e=>e.id));
export const FULL_CATALOG=[...EXERCISES,...SOURCE_EXERCISES.filter(e=>!localizedIds.has(e.id))];
export const EXERCISE_GROUPS=['Все',...new Set(FULL_CATALOG.map(e=>e.group))];
export function searchExercises(query:string,group='Все',custom:CatalogExercise[]=[]){
 const needle=normalizeExercise(query),words=needle.split(/\s+/).filter(Boolean);
 const rank=(e:CatalogExercise)=>{
  const name=normalizeExercise(e.name),aliases=e.aliases.map(normalizeExercise);
  if(needle&&(name===needle||aliases.includes(needle)))return 0;
  if(needle&&(name.startsWith(needle)||aliases.some(a=>a.startsWith(needle))))return 1;
  return 2;
 };
 const localized=(e:CatalogExercise)=>/[а-яё]/i.test(e.name)?0:1;
 return [...custom,...FULL_CATALOG].filter(e=>(group==='Все'||e.group===group)&&words.every(word=>normalizeExercise([e.id,e.name,e.group,...e.aliases].join(' ')).includes(word))).sort((a,b)=>localized(a)-localized(b)||rank(a)-rank(b)||a.name.localeCompare(b.name,'ru'));
}
