import {getDatabase} from './database';
import {draftWriteGate} from './draftWriteGate';
import {generateId} from '@/utils/id';
import {parseStoredTemplate,encodeStoredTemplate,templateVisibleTo,templateFromRows,templateName,type TemplateExercise} from '@/utils/workoutTemplates';
import type {ExerciseInput} from '@/utils/journalEntry';
import type {SQLiteDatabase} from 'expo-sqlite';
export type WorkoutTemplate={id:string;name:string;clientId:string|null;rows:TemplateExercise[]};
type Row={id:string;name:string;payload:string};
const decode=(r:Row):WorkoutTemplate=>({id:r.id,name:templateName(r.name),...parseStoredTemplate(r.payload)});
async function requireActive(tx:SQLiteDatabase,id:string){if(!await tx.getFirstAsync('SELECT id FROM clients WHERE id=? AND archived=0',[id]))throw Error('Выберите активного подопечного');}
async function requireTemplate(tx:SQLiteDatabase,id:string,owner:string|null){
 const row=await tx.getFirstAsync<Row>('SELECT id,name,payload FROM workout_templates WHERE id=?',[id]);
 if(!row)throw Error('Шаблон не найден');const t=decode(row);if(t.clientId!==owner)throw Error('Шаблон относится к другому подопечному');return t;
}
export async function getWorkoutTemplates(clientId:string|null=null):Promise<WorkoutTemplate[]>{
 const db=await getDatabase();
 const rows=await db.getAllAsync<Row>('SELECT id,name,payload FROM workout_templates ORDER BY created_at DESC,id');
 return rows.map(decode).filter(t=>templateVisibleTo(t,clientId));
}
export async function saveWorkoutTemplate(clientId:string,name:string,rows:ExerciseInput[],id?:string,generation?:number){
 const normalized=templateName(name),payload=encodeStoredTemplate(clientId,templateFromRows(rows));
 return draftWriteGate.run(async()=>{const db=await getDatabase();await db.withExclusiveTransactionAsync(async tx=>{
  await requireActive(tx,clientId);
  if(id){await requireTemplate(tx,id,clientId);await tx.runAsync('UPDATE workout_templates SET name=?,payload=? WHERE id=?',[normalized,payload,id]);}
  else await tx.runAsync('INSERT INTO workout_templates(id,name,payload,created_at) VALUES(?,?,?,?)',[generateId(),normalized,payload,new Date().toISOString()]);
 });},generation);
}
export async function copyWorkoutTemplate(id:string,sourceOwner:string|null,target:string,generation?:number){
 return draftWriteGate.run(async()=>{const db=await getDatabase();await db.withExclusiveTransactionAsync(async tx=>{
  await requireActive(tx,target);const t=await requireTemplate(tx,id,sourceOwner);
  if(t.clientId===target)throw Error('Выберите другого подопечного');
  await tx.runAsync('INSERT INTO workout_templates(id,name,payload,created_at) VALUES(?,?,?,?)',[generateId(),t.name,encodeStoredTemplate(target,t.rows),new Date().toISOString()]);
 });},generation);
}
export async function deleteWorkoutTemplate(id:string,owner:string|null,generation?:number){
 return draftWriteGate.run(async()=>{const db=await getDatabase();await db.withExclusiveTransactionAsync(async tx=>{await requireTemplate(tx,id,owner);await tx.runAsync('DELETE FROM workout_templates WHERE id=?',[id]);});},generation);
}
