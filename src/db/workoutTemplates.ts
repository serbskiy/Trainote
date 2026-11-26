import {getDatabase} from './database';
import {generateId} from '@/utils/id';
import {parseTemplate,templateFromRows,templateName,type TemplateExercise} from '@/utils/workoutTemplates';
import type {ExerciseInput} from '@/utils/journalEntry';
export type WorkoutTemplate={id:string;name:string;rows:TemplateExercise[]};
export async function getWorkoutTemplates():Promise<WorkoutTemplate[]>{
 const db=await getDatabase();
 const rows=await db.getAllAsync<{id:string;name:string;payload:string}>('SELECT id,name,payload FROM workout_templates ORDER BY created_at DESC,id');
 return rows.map(r=>({id:r.id,name:r.name,rows:parseTemplate(r.payload)}));
}
export async function saveWorkoutTemplate(name:string,rows:ExerciseInput[]){
 const db=await getDatabase();
 await db.runAsync('INSERT INTO workout_templates(id,name,payload,created_at) VALUES(?,?,?,?)',[generateId(),templateName(name),JSON.stringify(templateFromRows(rows)),new Date().toISOString()]);
}
export async function deleteWorkoutTemplate(id:string){
 const db=await getDatabase();
 await db.runAsync('DELETE FROM workout_templates WHERE id=?',[id]);
}
