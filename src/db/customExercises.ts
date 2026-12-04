import {getDatabase} from './database';
import {generateId} from '@/utils/id';
import {normalizeExercise} from '@/utils/exerciseSearch';
import {parseCustomAliases,validateCustomExercise} from '@/utils/customExercises';
import type {CatalogExercise} from '@/data/exerciseCatalog';
type Row={id:string;name:string;muscle_group:string;aliases:string};
const read=(r:Row):CatalogExercise=>({id:r.id,name:r.name,group:r.muscle_group,aliases:parseCustomAliases(r.aliases)});
export async function getCustomExercises(){
 const db=await getDatabase();
 return (await db.getAllAsync<Row>('SELECT id,name,muscle_group,aliases FROM custom_exercises ORDER BY name')).map(read);
}
export async function saveCustomExercise(name:string,group:string,aliases:string,id?:string){
 const db=await getDatabase();let result:CatalogExercise|null=null;
 await db.withExclusiveTransactionAsync(async tx=>{
  const existing=(await tx.getAllAsync<Row>('SELECT id,name,muscle_group,aliases FROM custom_exercises')).map(read);
  if(id&&!existing.some(e=>e.id===id))throw Error('Упражнение не найдено');
  const unchanged=existing.some(x=>x.id===id&&normalizeExercise(x.name)===normalizeExercise(name.replace(/\s+/g,' ')));
  const e=validateCustomExercise(name,group,aliases,existing.filter(x=>x.id!==id),unchanged),key=id??'custom-'+generateId();
  if(id)await tx.runAsync('UPDATE custom_exercises SET name=?,muscle_group=?,aliases=? WHERE id=?',[e.name,e.group,JSON.stringify(e.aliases),key]);
  else await tx.runAsync('INSERT INTO custom_exercises(id,name,muscle_group,aliases) VALUES(?,?,?,?)',[key,e.name,e.group,JSON.stringify(e.aliases)]);
  result={id:key,...e};
 });
 return result;
}
export async function deleteCustomExercise(id:string){
 const db=await getDatabase();await db.runAsync('DELETE FROM custom_exercises WHERE id=?',[id]);
}
