import {EXERCISES,type CatalogExercise} from '../data/exerciseCatalog.ts';
import {SOURCE_EXERCISES} from '../data/freeExerciseCatalog.ts';
import {RU_EXERCISE_NAMES} from '../data/exerciseNamesRu.ts';
export const normalizeExercise=(text:string)=>text.toLowerCase().replace(/ё/g,'е').replace(/[_-]/g,' ').trim().replace(/\s+/g,' ');
const localizedIds=new Set(EXERCISES.map(e=>e.id)),sourceById=new Map(SOURCE_EXERCISES.map(e=>[e.id,e]));
const withSource=(e:CatalogExercise):CatalogExercise=>{
 const source=sourceById.get(e.id);
 if(!source)return e;
 const name=localizedIds.has(e.id)?e.name:RU_EXERCISE_NAMES[e.id]??e.name;
 return {...e,name,aliases:[...new Set([...e.aliases,...source.aliases,...(source.name!==name?[source.name]:[])])]};
};
export const FULL_CATALOG=[...EXERCISES,...SOURCE_EXERCISES.filter(e=>!localizedIds.has(e.id))].map(withSource);
export const originalExerciseName=(id:string)=>sourceById.get(id)?.name;
export const EXERCISE_GROUPS=['Все',...new Set(FULL_CATALOG.map(e=>e.group))];
export const EQUIPMENT_FILTERS=['Любое','Штанга','Гантели','Тренажёр','Блок / кроссовер','Гири','Резинка','Свой вес','Фитбол','Медбол','EZ-гриф','Ролик','Другое / не указано'] as const;
export type EquipmentFilter=typeof EQUIPMENT_FILTERS[number];
const equipmentTerms:Record<Exclude<EquipmentFilter,'Любое'|'Другое / не указано'>,string[]>={
 'Штанга':['barbell','штанга'],'Гантели':['dumbbell','гантели'],'Тренажёр':['machine','тренажёр'],'Блок / кроссовер':['cable','блок кроссовер'],
 'Гири':['kettlebells','гиря'],'Резинка':['bands','резинка'],'Свой вес':['body only','свой вес'],'Фитбол':['exercise ball','фитбол'],
 'Медбол':['medicine ball','медбол'],'EZ-гриф':['e-z curl bar','EZ гриф'],'Ролик':['foam roll','ролик']
};
function index(e:CatalogExercise){
 const name=normalizeExercise(e.name),aliases=e.aliases.map(normalizeExercise);
 const equipment=Object.entries(equipmentTerms).filter(([,terms])=>terms.some(t=>aliases.includes(normalizeExercise(t)))).map(([key])=>key);
 return {e,name,aliases,equipment,localized:/[а-яё]/i.test(e.name)?0:1,primary:localizedIds.has(e.id)||e.id.startsWith('custom-')?0:1,haystack:normalizeExercise([e.id,e.name,e.group,...e.aliases].join(' '))};
}
const builtinIndex=FULL_CATALOG.map(index);
export function searchExercises(query:string,group='Все',custom:CatalogExercise[]=[],equipment:EquipmentFilter='Любое'){
 const needle=normalizeExercise(query),words=needle.split(/\s+/).filter(Boolean);
 const rank=(e:ReturnType<typeof index>)=>{
  if(needle&&(e.name===needle||e.aliases.includes(needle)))return 0;
  if(needle&&(e.name.startsWith(needle)||e.aliases.some(a=>a.startsWith(needle))))return 1;
  if(needle&&words.every(w=>e.name.includes(w)))return 2;
  return 3;
 };
 return [...custom.map(index),...builtinIndex]
  .filter(x=>(group==='Все'||x.e.group===group)&&(equipment==='Любое'||(equipment==='Другое / не указано'?!x.equipment.length:x.equipment.includes(equipment)))&&words.every(word=>x.haystack.includes(word)))
  .sort((a,b)=>rank(a)-rank(b)||a.localized-b.localized||a.primary-b.primary||a.e.name.localeCompare(b.e.name,'ru'))
  .map(x=>x.e);
}
