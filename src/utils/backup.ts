import {parseJournalDraft} from './journalDraft.ts';
import {validCatalogId} from './exerciseIdentity.ts';
import {isLoadUnit} from './loadUnits.ts';
import {validateEvent, type EventDraft} from './schedule.ts';
import {parseCustomAliases,validateCustomExercise} from './customExercises.ts';
import type {CatalogExercise} from '../data/exerciseCatalog.ts';
import {parseStoredTemplate,templateName} from './workoutTemplates.ts';
import {validateBlock} from './trainingBlocks.ts';
type Cell=string|number|null;
export type BackupRow=Record<string,Cell>;
// Column descriptors: s text, n finite number, ? nullable. Never execute imported SQL.
export const BACKUP_TABLES={
 clients:'id:s name:s phone:s? telegram:s? email:s? goal:s? notes:s? avatar_color:s? archived:n? pinned:n training_format:s created_at:s updated_at:s',
 workouts:'id:s client_id:s date:s time:s duration:n type:s? notes:s? completed:n? created_at:s updated_at:s',
 subscriptions:'id:s client_id:s name:s total_sessions:n used_sessions:n? price:n? start_date:s end_date:s? active:n? created_at:s updated_at:s',
 schedule_events:'id:s title:s kind:s date:s time:s duration:n notes:s? status:s created_at:s updated_at:s',
 schedule_participants:'event_id:s client_id:s',
 journal_sessions:'id:s client_id:s date:s title:s fingerprint:s created_at:s',
 journal_exercises:'id:s session_id:s position:n raw:s name:s load:n? sets:n? reps:n? ambiguous:n load_unit:s catalog_id:s?',
 journal_sets:'exercise_id:s position:n load:n reps:n',
 workout_templates:'id:s name:s payload:s created_at:s',
 custom_exercises:'id:s name:s muscle_group:s aliases:s',
 journal_drafts:'client_id:s payload:s updated_at:s',
 journal_session_drafts:'session_id:s mode:s client_id:s payload:s updated_at:s',
 journal_inbox_draft:'id:s client_id:s? payload:s updated_at:s',
 training_blocks:'id:s client_id:s name:s total:n initial_used:n start_date:s end_date:s? created_local:s closed:n',
 schedule_block_rules:'event_id:s counted:n',
 block_debits:'event_id:s client_id:s block_id:s',
 notifications:'id:s title:s body:s type:s read:n? related_id:s? created_at:s',
} as const;
export type BackupTable=keyof typeof BACKUP_TABLES;
export const TABLE_ORDER=Object.keys(BACKUP_TABLES) as BackupTable[];
export const MAX_BACKUP_LENGTH=20_000_000;
export const MAX_BACKUP_ROWS=200_000;
export function columns(table:BackupTable){return BACKUP_TABLES[table].split(' ').map(x=>x.split(':')[0]);}
export type Backup={format:'trainote-backup';version:8;createdAt:string;tables:Record<BackupTable,BackupRow[]>};
function record(v:unknown):v is Record<string,unknown>{return !!v&&typeof v==='object'&&!Array.isArray(v);}
function invalid(message:string):never{throw Error('Некорректная резервная копия: '+message);}
export function parseBackup(raw:string):Backup{
 if(raw.length>MAX_BACKUP_LENGTH)throw Error('Копия превышает допустимый размер (20 млн символов)');
 let v:unknown;
 try{v=JSON.parse(raw);}catch{throw Error('Не удалось прочитать JSON');}
 if(!record(v)||v.format!=='trainote-backup'||(v.version!==1&&v.version!==2&&v.version!==3&&v.version!==4&&v.version!==5&&v.version!==6&&v.version!==7&&v.version!==8)||typeof v.createdAt!=='string'||!Number.isFinite(Date.parse(v.createdAt))||!record(v.tables))return invalid('неизвестный формат или версия');
 const expected=TABLE_ORDER.filter(t=>!(v.version===1&&t==='journal_sets')&&!(Number(v.version)<3&&t==='workout_templates')&&!(Number(v.version)<4&&t==='custom_exercises')&&!(Number(v.version)<5&&t==='journal_drafts')&&!(Number(v.version)<6&&t==='journal_session_drafts')&&!(Number(v.version)<7&&t==='journal_inbox_draft'));
 if(Object.keys(v.tables).length!==expected.length||expected.some(t=>!Object.prototype.hasOwnProperty.call(v.tables,t)))return invalid('неполный набор таблиц');
 const tables={} as Backup['tables'];let count=0;
 for(const t of TABLE_ORDER){
  const list=expected.includes(t)?v.tables[t]:[];
  if(!Array.isArray(list))return invalid('нет таблицы '+t);
  count+=list.length;if(count>MAX_BACKUP_ROWS)return invalid('слишком много записей');
  const spec=BACKUP_TABLES[t].split(' ').map(x=>x.split(':'));
  tables[t]=list.map((row,i)=>{
   if(!record(row))return invalid(t+' / '+(i+1));
   const normalized=t==='clients'?{pinned:0,training_format:'unspecified',...row}:t==='journal_exercises'?{...(Number(v.version)<5?{load_unit:'unspecified'}:{}),...(Number(v.version)<8?{catalog_id:null}:{}),...row}:row;
   if(Object.keys(normalized).length!==spec.length)return invalid(t+' / '+(i+1));
   const result:BackupRow={};
   for(const [k,kind] of spec){
    if(!Object.prototype.hasOwnProperty.call(normalized,k))return invalid(t+' / '+k);
    const x=normalized[k];
    if(t==='journal_exercises'&&k==='catalog_id'&&x!==null&&!validCatalogId(x))return invalid('неверная связь упражнения');
    if(t==='journal_exercises'&&k==='load_unit'&&!isLoadUnit(x))return invalid('неверные единицы нагрузки');
    if(t==='clients'&&k==='training_format'&&x!=='online'&&x!=='offline'&&x!=='unspecified')return invalid('неверный формат занятий');
    if(t==='clients'&&k==='pinned'&&x!==0&&x!==1)return invalid('неверное закрепление');
    if(x===null&&kind.endsWith('?'))result[k]=null;
    else if(kind.startsWith('s')&&typeof x==='string')result[k]=x;
    else if(kind.startsWith('n')&&typeof x==='number'&&Number.isFinite(x))result[k]=x;
    else return invalid(t+' / '+k);
   }
   return result;
  });
 }
 for(const row of tables.workout_templates){try{templateName(String(row.name));parseStoredTemplate(String(row.payload));}catch{return invalid('неверный шаблон тренировки');}}
 const custom:CatalogExercise[]=[];
 for(const row of tables.custom_exercises){try{
  const aliases=parseCustomAliases(String(row.aliases));
  const e=validateCustomExercise(String(row.name),String(row.muscle_group),aliases.join(','),custom,true);
  if(!String(row.id).startsWith('custom-')||custom.some(x=>x.id===row.id))return invalid('идентификатор своего упражнения');
  custom.push({id:String(row.id),...e});
 }catch{return invalid('неверное собственное упражнение');}}
 // Every single-column primary key must be unique before showing restore confirmation.
 for(const t of TABLE_ORDER){
  if(!columns(t).includes('id'))continue;
  const ids=new Set<Cell>();
  for(const r of tables[t]){if(typeof r.id!=='string'||!r.id.trim()||ids.has(r.id))return invalid('повтор или отсутствие идентификатора: '+t);ids.add(r.id);}
 }
 const clients=new Set(tables.clients.map(r=>r.id));
 for(const r of tables.workout_templates){const owner=parseStoredTemplate(String(r.payload)).clientId;if(owner!==null&&!clients.has(owner))return invalid('нет подопечного шаблона');}
 for(const r of tables.journal_inbox_draft){
  if(r.id!=='inbox'||r.client_id!==null&&!clients.has(r.client_id))return invalid('неверный черновик быстрой записи');
  try{parseJournalDraft(String(r.payload));}catch{return invalid('повреждённый черновик быстрой записи');}
 }
 const draftClients=new Set<Cell>();
 for(const r of tables.journal_drafts){if(!clients.has(r.client_id)||draftClients.has(r.client_id))return invalid('некорректный черновик подопечного');draftClients.add(r.client_id);try{parseJournalDraft(String(r.payload));}catch{return invalid('неверный черновик');}}
 const events=new Map(tables.schedule_events.map(r=>[r.id,r]));
 const fingerprints=new Set<string>();
 for(const r of tables.journal_sessions){const key=JSON.stringify([r.client_id,r.fingerprint]);if(fingerprints.has(key))return invalid('повтор отпечатка тренировки');fingerprints.add(key);}
 const sessions=new Set(tables.journal_sessions.map(r=>r.id));
 const sessionOwners=new Map(tables.journal_sessions.map(r=>[r.id,r.client_id]));
 const sessionDraftKeys=new Set<string>();
 for(const r of tables.journal_session_drafts){
  const key=JSON.stringify([r.session_id,r.mode]);
  if(!sessions.has(r.session_id)||!clients.has(r.client_id)||(r.mode!=='edit'&&r.mode!=='copy')||r.mode==='copy'&&sessionOwners.get(r.session_id)!==r.client_id||sessionDraftKeys.has(key))return invalid('неверный черновик тренировки');
  sessionDraftKeys.add(key);try{parseJournalDraft(String(r.payload));}catch{return invalid('повреждённый черновик тренировки');}
 }
 const blocks=new Map(tables.training_blocks.map(r=>[r.id,r]));
 const pairs=new Set<string>(),members=new Map<Cell,string[]>();
 for(const t of ['workouts','subscriptions','journal_sessions','training_blocks'] as const)for(const r of tables[t])if(!clients.has(r.client_id))return invalid('нет подопечного');
 for(const r of tables.schedule_participants){
  if(!events.has(r.event_id)||!clients.has(r.client_id))return invalid('нет участника или события');
  const pair=JSON.stringify([r.event_id,r.client_id]);if(pairs.has(pair))return invalid('повтор участника');pairs.add(pair);
  const list=members.get(r.event_id)??[];list.push(String(r.client_id));members.set(r.event_id,list);
 }
 for(const r of tables.schedule_events){
  const e={title:r.title,date:r.date,time:r.time,duration:r.duration,kind:r.kind,status:r.status,notes:r.notes??'',clientIds:members.get(r.id)??[]} as EventDraft;
  if(validateEvent(e))return invalid('неверное событие '+r.id);
 }
 const exercises=new Map(tables.journal_exercises.map(r=>[r.id,r]));
 for(const r of tables.journal_exercises){
  if(!sessions.has(r.session_id))return invalid('нет тренировки для упражнения');
  if(r.ambiguous!==0&&r.ambiguous!==1)return invalid('статус распознавания упражнения');
  if(!Number.isSafeInteger(r.position)||Number(r.position)<0||!String(r.name).trim())return invalid('неверное упражнение');
  if(r.ambiguous===0){
   if(!Number.isSafeInteger(r.sets)||Number(r.sets)<1)return invalid('неверное количество подходов');
   if(r.load!==null||r.reps!==null){
    if(typeof r.load!=='number'||r.load<0||!Number.isSafeInteger(r.reps)||Number(r.reps)<1||r.load_unit==='bodyweight'&&r.load!==0)return invalid('неверная числовая нагрузка');
   }
  }
 }
 const positions=new Map<Cell,Set<number>>();
 for(const r of tables.journal_sets){
  const e=exercises.get(r.exercise_id),position=Number(r.position),reps=Number(r.reps);
  if(!e||e.ambiguous!==0||e.load!==null||e.reps!==null||!Number.isSafeInteger(position)||position<0||position>=100||Number(r.load)<0||e.load_unit==='bodyweight'&&r.load!==0||!Number.isSafeInteger(reps)||reps<1)return invalid('неверный отдельный подход');
  const seen=positions.get(r.exercise_id)??new Set<number>();
  if(seen.has(position))return invalid('повтор позиции подхода');
  seen.add(position);positions.set(r.exercise_id,seen);
 }
 for(const [id,seen] of positions){
  if(exercises.get(id)?.sets!==seen.size||Array.from({length:seen.size},(_,i)=>i).some(i=>!seen.has(i)))return invalid('неполная последовательность подходов');
 }
 for(const r of tables.journal_exercises)if(r.ambiguous===0&&r.load===null&&r.reps===null&&r.sets!==null&&!positions.has(r.id))return invalid('отсутствуют отдельные подходы');
 for(const r of tables.training_blocks){
  try{validateBlock({name:String(r.name),total:Number(r.total),initialUsed:Number(r.initial_used),startDate:String(r.start_date),endDate:r.end_date===null?'':String(r.end_date)});}catch{return invalid('неверный блок');}
  if(r.closed!==0&&r.closed!==1)return invalid('статус блока');
 }
 const rules=new Set<Cell>();
 for(const r of tables.schedule_block_rules){if(!events.has(r.event_id)||rules.has(r.event_id)||(r.counted!==0&&r.counted!==1))return invalid('правило списания');rules.add(r.event_id);}
 const totals=new Map<Cell,number>(),debits=new Set<string>();
 for(const r of tables.block_debits){
  const b=blocks.get(r.block_id),e=events.get(r.event_id),pair=JSON.stringify([r.event_id,r.client_id]);
  if(!b||b.client_id!==r.client_id||!e||e.status!=='completed'||!pairs.has(pair)||debits.has(pair))return invalid('неверное списание');
  debits.add(pair);totals.set(r.block_id,(totals.get(r.block_id)??0)+1);
 }
 for(const b of tables.training_blocks)if(Number(b.initial_used)+(totals.get(b.id)??0)>Number(b.total))return invalid('превышен остаток блока');
 return {format:'trainote-backup',version:8,createdAt:v.createdAt,tables};
}
export function backupSummary(b:Backup){return {clients:b.tables.clients.length,events:b.tables.schedule_events.length,journal:b.tables.journal_sessions.length,blocks:b.tables.training_blocks.length};}
