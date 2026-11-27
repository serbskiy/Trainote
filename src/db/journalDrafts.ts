import {getDatabase} from './database';
import {parseJournalDraft,hasDraftContent,type JournalDraft} from '@/utils/journalDraft';
// Serialize writes, including removal after successful training save.
import {draftWriteGate} from './draftWriteGate';
const serial=draftWriteGate.run;
export function readJournalDraft(clientId:string){return serial(async()=>{
 const db=await getDatabase();
 const row=await db.getFirstAsync<{payload:string}>('SELECT payload FROM journal_drafts WHERE client_id=?',[clientId]);
 return row?parseJournalDraft(row.payload):null;
});}
export function writeJournalDraft(clientId:string,draft:JournalDraft,generation?:number){return serial(async()=>{
 const db=await getDatabase();
 const clean=parseJournalDraft(JSON.stringify(draft));
 if(!hasDraftContent(clean)){await db.runAsync('DELETE FROM journal_drafts WHERE client_id=?',[clientId]);return;}
 const result=await db.runAsync('INSERT INTO journal_drafts(client_id,payload,updated_at) SELECT id,?,? FROM clients WHERE id=? AND archived=0 ON CONFLICT(client_id) DO UPDATE SET payload=excluded.payload,updated_at=excluded.updated_at',[JSON.stringify(clean),new Date().toISOString(),clientId]);
 if(!result.changes)throw Error('Подопечный не найден или в архиве');
},generation);}
export function removeJournalDraft(clientId:string){return serial(async()=>{
 const db=await getDatabase();await db.runAsync('DELETE FROM journal_drafts WHERE client_id=?',[clientId]);
});}

export type SessionDraftMode='edit'|'copy';
export function readSessionDraft(sessionId:string,mode:SessionDraftMode){return serial(async()=>{
 const db=await getDatabase();
 const row=await db.getFirstAsync<{payload:string;client_id:string}>('SELECT payload,client_id FROM journal_session_drafts WHERE session_id=? AND mode=?',[sessionId,mode]);
 return row?{clientId:row.client_id,draft:parseJournalDraft(row.payload)}:null;
});}
export function writeSessionDraft(sessionId:string,mode:SessionDraftMode,clientId:string,draft:JournalDraft,generation?:number){return serial(async()=>{
 const db=await getDatabase(),clean=parseJournalDraft(JSON.stringify(draft));
 const result=await db.runAsync("INSERT INTO journal_session_drafts(session_id,mode,client_id,payload,updated_at) SELECT s.id,?,c.id,?,? FROM journal_sessions s JOIN clients c ON c.id=? WHERE s.id=? AND (?='edit' OR (s.client_id=c.id AND c.archived=0)) ON CONFLICT(session_id,mode) DO UPDATE SET client_id=excluded.client_id,payload=excluded.payload,updated_at=excluded.updated_at",[mode,JSON.stringify(clean),new Date().toISOString(),clientId,sessionId,mode]);
 if(!result.changes)throw Error('Не удалось сохранить черновик: исходная тренировка или подопечный недоступны');
},generation);}
export function removeSessionDraft(sessionId:string,mode:SessionDraftMode,generation?:number){return serial(async()=>{
 const db=await getDatabase();await db.runAsync('DELETE FROM journal_session_drafts WHERE session_id=? AND mode=?',[sessionId,mode]);
},generation);}

export function readInboxDraft(){return serial(async()=>{
 const db=await getDatabase();
 const row=await db.getFirstAsync<{payload:string;client_id:string|null}>("SELECT payload,client_id FROM journal_inbox_draft WHERE id='inbox'");
 return row?{clientId:row.client_id??'',draft:parseJournalDraft(row.payload)}:null;
});}
export function writeInboxDraft(clientId:string,draft:JournalDraft,generation?:number){return serial(async()=>{
 const db=await getDatabase(),clean=parseJournalDraft(JSON.stringify(draft));
 if(!clientId&&!hasDraftContent(clean)){await db.runAsync("DELETE FROM journal_inbox_draft WHERE id='inbox'");return;}
 if(clientId&&!await db.getFirstAsync("SELECT id FROM clients WHERE id=? AND archived=0",[clientId]))throw Error('Подопечный не найден или в архиве');
 await db.runAsync("INSERT INTO journal_inbox_draft(id,client_id,payload,updated_at) VALUES('inbox',?,?,?) ON CONFLICT(id) DO UPDATE SET client_id=excluded.client_id,payload=excluded.payload,updated_at=excluded.updated_at",[clientId||null,JSON.stringify(clean),new Date().toISOString()]);
},generation);}
// Wait for all queued draft writes before saving the journal and deleting its draft.
export function commitAfterDraftWrites<T>(fn:()=>Promise<T>,generation?:number){return serial(fn,generation);}
