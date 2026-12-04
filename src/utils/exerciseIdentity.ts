import type {CatalogExercise} from '../data/exerciseCatalog.ts';
export function validCatalogId(value:unknown):value is string{
 return typeof value==='string'&&value.length>0&&value.length<=200&&value.trim()===value&&!/[\u0000-\u001f\u007f]/.test(value);
}
export type ExerciseIdentity={name:string;catalogId?:string};
const normalizedName=(name:string)=>name.trim().toLocaleLowerCase('ru-RU').replace(/ё/g,'е').replace(/\s+/g,' ');
export function exerciseIdentity(e:ExerciseIdentity){
 return validCatalogId(e.catalogId)?'catalog:'+e.catalogId:'name:'+normalizedName(e.name);
}
export function exerciseChoices(entries:ExerciseIdentity[],catalog:CatalogExercise[]){
 const byId=new Map(catalog.map(e=>[e.id,e.name])),choices=new Map<string,{key:string;name:string;linked:boolean}>();
 for(const e of entries){
  const key=exerciseIdentity(e);
  if(!choices.has(key))choices.set(key,{key,name:(e.catalogId?byId.get(e.catalogId):undefined)??e.name,linked:!!e.catalogId});
 }
 const counts=new Map<string,number>();
 for(const e of choices.values()){const n=normalizedName(e.name);counts.set(n,(counts.get(n)??0)+1);}
 return [...choices.values()].map(e=>({...e,label:(counts.get(normalizedName(e.name))??0)>1?e.name+(e.linked?' · '+e.key.slice(8):' · без связи'):e.name})).sort((a,b)=>a.label.localeCompare(b.label,'ru'));
}
export function matchesExercise(e:ExerciseIdentity,selector:string|{key:string}){
 return typeof selector==='string'?normalizedName(e.name)===normalizedName(selector):exerciseIdentity(e)===selector.key;
}
