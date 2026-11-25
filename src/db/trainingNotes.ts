import {getDatabase} from './database';
import {generateId} from '@/utils/id';
import {sessionFingerprint,type NoteSession,type NoteExercise} from '@/utils/trainingNotes';
export type JournalSession=NoteSession&{id:string;clientId:string;clientName:string};
export async function importTrainingNotes(clientId:string,sessions:NoteSession[]){
 const db=await getDatabase(),now=new Date().toISOString();
 let inserted=0,duplicates=0;
 await db.withExclusiveTransactionAsync(async tx=>{
  const client=await tx.getFirstAsync<{id:string}>('SELECT id FROM clients WHERE id=? AND archived=0',[clientId]);
  if(!client)throw new Error('Выберите активного подопечного');
  for(const s of sessions){
   const id=generateId(),fingerprint=sessionFingerprint(s);
   const prior=await tx.getFirstAsync<{id:string}>('SELECT id FROM journal_sessions WHERE client_id=? AND fingerprint=?',[clientId,fingerprint]);
   if(prior){duplicates++;continue;}
   await tx.runAsync('INSERT INTO journal_sessions(id,client_id,date,title,fingerprint,created_at) VALUES(?,?,?,?,?,?)',[id,clientId,s.date,s.title,fingerprint,now]);
   for(const [i,e] of s.exercises.entries())await tx.runAsync('INSERT INTO journal_exercises(id,session_id,position,raw,name,load,sets,reps,ambiguous) VALUES(?,?,?,?,?,?,?,?,?)',[generateId(),id,i,e.raw,e.name,e.load,e.sets,e.reps,e.ambiguous?1:0]);
   inserted++;
  }
 });
 return {inserted,duplicates};
}
export async function getJournal():Promise<JournalSession[]>{
 const db=await getDatabase();
 const sessions=await db.getAllAsync<{id:string;client_id:string;client_name:string;date:string;title:string}>('SELECT s.id,s.client_id,c.name AS client_name,s.date,s.title FROM journal_sessions s JOIN clients c ON c.id=s.client_id ORDER BY s.date DESC,s.created_at DESC');
 const entries=await db.getAllAsync<Omit<NoteExercise,'ambiguous'>&{session_id:string;ambiguous:number}>('SELECT session_id,raw,name,load,sets,reps,ambiguous FROM journal_exercises ORDER BY position');
 return sessions.map(s=>({id:s.id,clientId:s.client_id,clientName:s.client_name,date:s.date,title:s.title,exercises:entries.filter(e=>e.session_id===s.id).map(e=>({raw:e.raw,name:e.name,load:e.load,sets:e.sets,reps:e.reps,ambiguous:!!e.ambiguous}))}));
}
