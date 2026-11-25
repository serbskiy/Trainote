import {EXERCISES} from '../data/exerciseCatalog.ts';
const normalize=(text:string)=>text.toLowerCase().replace(/ё/g,'е').replace(/[_-]/g,' ').trim();
export function searchExercises(query:string,group='Все'){
 const words=normalize(query).split(/\s+/).filter(Boolean);
 return EXERCISES.filter(e=>(group==='Все'||e.group===group)&&words.every(word=>normalize([e.id,e.name,e.group,...e.aliases].join(' ')).includes(word))).sort((a,b)=>a.name.localeCompare(b.name,'ru'));
}
export const EXERCISE_GROUPS=['Все',...new Set(EXERCISES.map(e=>e.group))];
