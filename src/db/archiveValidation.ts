// Candidate large-archive validation. Run on the uncommitted replacement only.
import {TABLE_ORDER,columns,type BackupRow,type BackupTable} from '../utils/backup.ts';
import {validCatalogId} from '../utils/exerciseIdentity.ts';
import {isLoadUnit} from '../utils/loadUnits.ts';
import {validateEvent,type EventDraft} from '../utils/schedule.ts';
import {validateBlock} from '../utils/trainingBlocks.ts';
import {parseJournalDraft} from '../utils/journalDraft.ts';
import {parseCustomAliases,validateCustomExercise} from '../utils/customExercises.ts';
import {normalizeExercise} from '../utils/exerciseSearch.ts';
import {parseStoredTemplate,templateName} from '../utils/workoutTemplates.ts';
import type {BackupConnection} from './backupEngine.ts';
const invalid=(reason:string):never=>{throw Error('Archive integrity: '+reason);};
async function requireEmpty(db:BackupConnection,sql:string,reason:string){
 if((await db.all(sql)).length)invalid(reason);
}
async function* rows(db:BackupConnection,table:BackupTable,extra=''):AsyncGenerator<BackupRow>{
 let cursor:number|null=null;
 for(;;){
  const page: (BackupRow&{archive_rowid:number})[]=await db.all<BackupRow&{archive_rowid:number}>('SELECT t.rowid AS archive_rowid,'+columns(table).map(k=>'t.'+k).join(',')+extra+' FROM '+table+' t'+(cursor===null?'':' WHERE t.rowid>?')+' ORDER BY t.rowid LIMIT ?',cursor===null?[128]:[cursor,128]);
  for(const row of page){
   if(!Number.isSafeInteger(row.archive_rowid)||(cursor!==null&&row.archive_rowid<=cursor))invalid('row cursor');
   cursor=row.archive_rowid;yield row;
  }
  if(page.length<128)return;
 }
}
export async function validateArchiveDatabase(db:BackupConnection){
 await requireEmpty(db,'SELECT 1 FROM pragma_foreign_key_check LIMIT 1','foreign keys');
 for(const table of TABLE_ORDER){
  if(!columns(table).includes('id'))continue;
  for await(const r of rows(db,table))if(typeof r.id!=='string'||!r.id.trim())invalid('empty identifier');
 }
 const customNames=new Set<string>();
 for await(const r of rows(db,'custom_exercises')){
  const aliases=parseCustomAliases(String(r.aliases));
  const e=validateCustomExercise(String(r.name),String(r.muscle_group),aliases.join(','),[],true);
  const name=normalizeExercise(e.name);
  if(!String(r.id).startsWith('custom-')||customNames.has(name))invalid('custom exercise');
  customNames.add(name);
 }
 for await(const r of rows(db,'workout_templates')){templateName(String(r.name));const owner=parseStoredTemplate(String(r.payload)).clientId;if(owner!==null&&!(await db.all('SELECT 1 FROM clients WHERE id=? LIMIT 1',[owner])).length)invalid('template owner');}
 for(const table of ['journal_drafts','journal_session_drafts','journal_inbox_draft'] as const)for await(const r of rows(db,table))parseJournalDraft(String(r.payload));
 await requireEmpty(db,"SELECT 1 FROM journal_session_drafts d JOIN journal_sessions s ON s.id=d.session_id WHERE d.mode='copy' AND d.client_id<>s.client_id LIMIT 1",'draft owner');
 for await(const r of rows(db,'schedule_events',',(SELECT COUNT(*) FROM schedule_participants p WHERE p.event_id=t.id) AS participant_count')){
  // validateEvent only needs cardinalities 0,1,2 or >2; FK and PK establish uniqueness.
  const count=Number(r.participant_count);
  const event={title:r.title,kind:r.kind,date:r.date,time:r.time,duration:r.duration,notes:r.notes??'',status:r.status,clientIds:Array.from({length:Math.min(count,3)},(_,i)=>String(i))} as EventDraft;
  if(validateEvent(event))invalid('schedule event');
 }
 for await(const r of rows(db,'journal_exercises')){
  if(r.catalog_id!==null&&!validCatalogId(r.catalog_id))invalid('catalog ID');
  if(!isLoadUnit(r.load_unit)||!Number.isSafeInteger(r.position)||Number(r.position)<0||!String(r.name).trim()||(r.ambiguous!==0&&r.ambiguous!==1))invalid('exercise');
  if(r.ambiguous===0){
   if(!Number.isSafeInteger(r.sets)||Number(r.sets)<1)invalid('set count');
   if(r.load!==null||r.reps!==null)if(typeof r.load!=='number'||r.load<0||!Number.isSafeInteger(r.reps)||Number(r.reps)<1||r.load_unit==='bodyweight'&&r.load!==0)invalid('grouped load');
  }
 }
 await requireEmpty(db,`SELECT 1 FROM journal_sets j JOIN journal_exercises e ON e.id=j.exercise_id
 WHERE e.ambiguous<>0 OR e.load IS NOT NULL OR e.reps IS NOT NULL OR (e.load_unit='bodyweight' AND j.load<>0) OR j.position<0 OR j.position>=100 OR j.position<>CAST(j.position AS INTEGER) OR j.load<0 OR j.reps<1 OR j.reps<>CAST(j.reps AS INTEGER) OR j.reps>9007199254740991 LIMIT 1`,'individual set');
 await requireEmpty(db,`SELECT 1 FROM journal_exercises e LEFT JOIN journal_sets j ON j.exercise_id=e.id
 WHERE e.ambiguous=0 AND e.load IS NULL AND e.reps IS NULL
 GROUP BY e.id HAVING COUNT(j.position)<>e.sets OR MIN(j.position)<>0 OR MAX(j.position)<>e.sets-1 LIMIT 1`,'incomplete set sequence');
 for await(const r of rows(db,'training_blocks'))validateBlock({name:String(r.name),total:Number(r.total),initialUsed:Number(r.initial_used),startDate:String(r.start_date),endDate:r.end_date===null?'':String(r.end_date)});
 await requireEmpty(db,`SELECT 1 FROM block_debits d JOIN training_blocks b ON b.id=d.block_id JOIN schedule_events e ON e.id=d.event_id
 LEFT JOIN schedule_participants p ON p.event_id=d.event_id AND p.client_id=d.client_id
 WHERE b.client_id<>d.client_id OR e.status<>'completed' OR p.client_id IS NULL LIMIT 1`,'debit owner or status');
 await requireEmpty(db,`SELECT 1 FROM training_blocks b LEFT JOIN block_debits d ON d.block_id=b.id GROUP BY b.id
 HAVING b.initial_used+COUNT(d.event_id)>b.total LIMIT 1`,'block capacity');
}
