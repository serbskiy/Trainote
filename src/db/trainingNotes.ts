import type {SQLiteDatabase} from 'expo-sqlite';
import {clearCommittedDraft,type DraftKey} from './draftCommit';
import {journalScope,JOURNAL_PAGE_SIZE,type JournalFilter} from './journalScope';
import {getDatabase} from './database';
import {validCatalogId} from '@/utils/exerciseIdentity';
import {loadUnit,type LoadUnit} from '@/utils/loadUnits';
import {generateId} from '@/utils/id';
import {matchClientName} from '@/utils/clientMatch';
import {sessionFingerprint,validateNotePreview,type NoteSession,type NoteExercise,type NoteSet} from '@/utils/trainingNotes';
export type JournalSession=NoteSession&{id:string;clientId:string;clientName:string};
async function insertExercises(tx:SQLiteDatabase,id:string,exercises:NoteExercise[]){
 for(const [i,e] of exercises.entries()){
  const exerciseId=generateId();
  await tx.runAsync('INSERT INTO journal_exercises(id,session_id,position,raw,name,load,sets,reps,ambiguous,load_unit,catalog_id) VALUES(?,?,?,?,?,?,?,?,?,?,?)',[exerciseId,id,i,e.raw,e.name,e.load,e.sets,e.reps,e.ambiguous?1:0,loadUnit(e.unit),validCatalogId(e.catalogId)?e.catalogId:null]);
  for(const [position,set] of (e.setDetails??[]).entries())await tx.runAsync('INSERT INTO journal_sets(exercise_id,position,load,reps) VALUES(?,?,?,?)',[exerciseId,position,set.load,set.reps]);
 }
}
function assertValidSessions(sessions:NoteSession[]){const errors=validateNotePreview(sessions);if(errors.length)throw Error(errors[0]);}
export async function importTrainingNotes(clientId:string,sessions:NoteSession[],newClientName?:string,newFormat?:'online'|'offline',draftKey?:DraftKey){
 assertValidSessions(sessions);
 const db=await getDatabase(),now=new Date().toISOString();
 let inserted=0,duplicates=0;
 await db.withExclusiveTransactionAsync(async tx=>{
  if(newClientName!==undefined){
   const name=newClientName.trim().replace(/\s+/g,' ');
   if(!name||name.length>150)throw Error('Введите имя подопечного (до 150 символов)');
   if(!sessions.length||sessions.some(s=>!s.exercises.length))throw Error('Нет тренировок для импорта');
   const existing=await tx.getAllAsync<{id:string;name:string;archived:number}>('SELECT id,name,archived FROM clients');
   if(matchClientName(name,existing).length)throw Error('Карточка с таким именем уже есть. Выберите её или уточните имя.');
   if(newFormat!=='online'&&newFormat!=='offline')throw Error('Выберите формат занятий');
   clientId=generateId();
   await tx.runAsync('INSERT INTO clients(id,name,archived,training_format,created_at,updated_at) VALUES(?,?,0,?,?,?)',[clientId,name,newFormat,now,now]);
  }
  const client=await tx.getFirstAsync<{id:string}>('SELECT id FROM clients WHERE id=? AND archived=0',[clientId]);
  if(!client)throw new Error('Выберите активного подопечного');
  for(const s of sessions){
   const id=generateId(),fingerprint=sessionFingerprint(s);
   const prior=await tx.getFirstAsync<{id:string}>('SELECT id FROM journal_sessions WHERE client_id=? AND fingerprint=?',[clientId,fingerprint]);
   if(prior){duplicates++;continue;}
   await tx.runAsync('INSERT INTO journal_sessions(id,client_id,date,title,fingerprint,created_at) VALUES(?,?,?,?,?,?)',[id,clientId,s.date,s.title,fingerprint,now]);
   await insertExercises(tx,id,s.exercises);
   inserted++;
  }
  if(inserted&&draftKey)await clearCommittedDraft({run:(sql,params)=>tx.runAsync(sql,params)},draftKey);
 });
 return {inserted,duplicates,clientId};
}
export type JournalSummary={clientId:string;count:number;lastDate:string};
export async function getJournalSummaries():Promise<JournalSummary[]>{
 const db=await getDatabase();
 return db.getAllAsync<JournalSummary>('SELECT client_id AS clientId,COUNT(*) AS count,MAX(date) AS lastDate FROM journal_sessions GROUP BY client_id');
}
export async function getJournal(filter:JournalFilter={}):Promise<JournalSession[]>{
 const db=await getDatabase();
 let result:JournalSession[]=[];
 await db.withExclusiveTransactionAsync(async tx=>{
 const {prefix,where,args}=journalScope(filter);
 const sessions=await tx.getAllAsync<{id:string;client_id:string;client_name:string;date:string;title:string}>(prefix+'SELECT s.id,s.client_id,c.name AS client_name,s.date,s.title FROM journal_sessions s JOIN clients c ON c.id=s.client_id'+where+' ORDER BY s.date DESC,s.created_at DESC,s.id',args);
 const entries=await tx.getAllAsync<Omit<NoteExercise,'ambiguous'|'setDetails'>&{id:string;session_id:string;ambiguous:number;load_unit:LoadUnit;catalog_id:string|null}>(prefix+'SELECT e.id,e.session_id,e.raw,e.name,e.load,e.sets,e.reps,e.ambiguous,e.load_unit,e.catalog_id FROM journal_exercises e JOIN journal_sessions s ON s.id=e.session_id'+where+' ORDER BY e.position',args);
 const sets=await tx.getAllAsync<NoteSet&{exercise_id:string}>(prefix+'SELECT j.exercise_id,j.load,j.reps FROM journal_sets j JOIN journal_exercises e ON e.id=j.exercise_id JOIN journal_sessions s ON s.id=e.session_id'+where+' ORDER BY j.position',args);
 const byExercise=new Map<string,NoteSet[]>();
 for(const set of sets){const list=byExercise.get(set.exercise_id)??[];list.push({load:set.load,reps:set.reps});byExercise.set(set.exercise_id,list);}
 const bySession=new Map<string,NoteExercise[]>();
 for(const e of entries){
  const list=bySession.get(e.session_id)??[],details=byExercise.get(e.id);
  list.push({raw:e.raw,name:e.name,load:e.load,sets:e.sets,reps:e.reps,ambiguous:!!e.ambiguous,unit:loadUnit(e.load_unit),...(validCatalogId(e.catalog_id)?{catalogId:e.catalog_id}:{}),...(details?.length?{setDetails:details}:{})});
  bySession.set(e.session_id,list);
 }
 result=sessions.map(s=>({id:s.id,clientId:s.client_id,clientName:s.client_name,date:s.date,title:s.title,exercises:bySession.get(s.id)??[]}));
 });
 return result;
}

export async function getJournalPage(clientId:string,page=0){
 const rows=await getJournal({clientId,page});
 return {sessions:rows.slice(0,JOURNAL_PAGE_SIZE),hasMore:rows.length>JOURNAL_PAGE_SIZE};
}
// Journal editing is independent from timed schedule events.
export async function updateJournal(id:string,clientId:string,s:NoteSession,draftKey?:DraftKey){
 assertValidSessions([s]);
 const db=await getDatabase();
 await db.withExclusiveTransactionAsync(async tx=>{
  const client=await tx.getFirstAsync<{id:string}>('SELECT id FROM clients WHERE id=?',[clientId]);
  if(!client)throw Error('Подопечный не найден');
  const prior=await tx.getFirstAsync<{id:string}>('SELECT id FROM journal_sessions WHERE client_id=? AND fingerprint=? AND id<>?',[clientId,sessionFingerprint(s),id]);
  if(prior)throw Error('Такая тренировка уже есть в истории');
  const result=await tx.runAsync('UPDATE journal_sessions SET client_id=?,date=?,title=?,fingerprint=? WHERE id=?',[clientId,s.date,s.title,sessionFingerprint(s),id]);
  if(!result.changes)throw Error('Тренировка не найдена');
  await tx.runAsync("DELETE FROM journal_session_drafts WHERE session_id=? AND mode='copy' AND client_id<>?",[id,clientId]);
  await tx.runAsync('DELETE FROM journal_sets WHERE exercise_id IN (SELECT id FROM journal_exercises WHERE session_id=?)',[id]);
  await tx.runAsync('DELETE FROM journal_exercises WHERE session_id=?',[id]);
  await insertExercises(tx,id,s.exercises);
  if(draftKey)await clearCommittedDraft({run:(sql,params)=>tx.runAsync(sql,params)},draftKey);
 });
}
export async function deleteJournal(id:string){
 const db=await getDatabase();
 await db.withExclusiveTransactionAsync(async tx=>{
  await tx.runAsync('DELETE FROM journal_session_drafts WHERE session_id=?',[id]);
  await tx.runAsync('DELETE FROM journal_sets WHERE exercise_id IN (SELECT id FROM journal_exercises WHERE session_id=?)',[id]);
  await tx.runAsync('DELETE FROM journal_exercises WHERE session_id=?',[id]);
  const result=await tx.runAsync('DELETE FROM journal_sessions WHERE id=?',[id]);
  if(!result.changes)throw Error('Тренировка не найдена');
 });
}
