import {FULL_CATALOG,normalizeExercise,EXERCISE_GROUPS} from './exerciseSearch.ts';
import type {CatalogExercise} from '../data/exerciseCatalog.ts';
export function validateCustomExercise(name:string,group:string,aliasText:string,existing:CatalogExercise[]=[],allowExistingBuiltinName=false){
 const n=name.trim().replace(/\s+/g,' ');
 if(!n||n.length>150)throw Error('Название упражнения: от 1 до 150 символов');
 if(group==='Все'||!EXERCISE_GROUPS.includes(group))throw Error('Выберите группу мышц');
 if([...(allowExistingBuiltinName?[]:FULL_CATALOG),...existing].some(e=>normalizeExercise(e.name)===normalizeExercise(n)))throw Error('Упражнение с таким названием уже есть');
 const aliases=[...new Set(aliasText.split(',').map(x=>x.trim()).filter(Boolean))];
 if(aliases.length>20||aliases.some(a=>a.length>100))throw Error('Не больше 20 синонимов до 100 символов');
 return {name:n,group,aliases};
}
export function parseCustomAliases(raw:string):string[]{
 const v:unknown=JSON.parse(raw);
 if(!Array.isArray(v)||v.length>20||v.some(x=>typeof x!=='string'||!x.trim()||x.length>100))throw Error('Некорректные синонимы');
 return v;
}
