import {getDatabase} from './database';
import {parseJournalDraft,hasDraftContent,type JournalDraft} from '@/utils/journalDraft';
// Serialize writes, including removal after successful training save.
let tail:Promise<unknown>=Promise.resolve();
function serial<T>(fn:()=>Promise<T>):Promise<T>{const next=tail.then(fn,fn);tail=next.catch(()=>{});return next;}
export function readJournalDraft(clientId:string){return serial(async()=>{
 const db=await getDatabase();
 const row=await db.getFirstAsync<{payload:string}>('SELECT payload FROM journal_drafts WHERE client_id=?',[clientId]);
 return row?parseJournalDraft(row.payload):null;
});}
export function writeJournalDraft(clientId:string,draft:JournalDraft){return serial(async()=>{
 const db=await getDatabase();
 const clean=parseJournalDraft(JSON.stringify(draft));
 if(!hasDraftContent(clean)){await db.runAsync('DELETE FROM journal_drafts WHERE client_id=?',[clientId]);return;}
 await db.runAsync('INSERT INTO journal_drafts(client_id,payload,updated_at) SELECT id,?,? FROM clients WHERE id=? AND archived=0 ON CONFLICT(client_id) DO UPDATE SET payload=excluded.payload,updated_at=excluded.updated_at',[JSON.stringify(clean),new Date().toISOString(),clientId]);
});}
export function removeJournalDraft(clientId:string){return serial(async()=>{
 const db=await getDatabase();await db.runAsync('DELETE FROM journal_drafts WHERE client_id=?',[clientId]);
});}

export type SessionDraftMode='edit'|'copy';
export function readSessionDraft(sessionId:string,mode:SessionDraftMode){return serial(async()=>{
 const db=await getDatabase();
 const row=await db.getFirstAsync<{payload:string;client_id:string}>('SELECT payload,client_id FROM journal_session_drafts WHERE session_id=? AND mode=?',[sessionId,mode]);
 return row?{clientId:row.client_id,draft:parseJournalDraft(row.payload)}:null;
});}
export function writeSessionDraft(sessionId:string,mode:SessionDraftMode,clientId:string,draft:JournalDraft){return serial(async()=>{
 const db=await getDatabase(),clean=parseJournalDraft(JSON.stringify(draft));
 await db.runAsync("INSERT INTO journal_session_drafts(session_id,mode,client_id,payload,updated_at) SELECT s.id,?,c.id,?,? FROM journal_sessions s JOIN clients c ON c.id=? WHERE s.id=? AND (?='edit' OR (s.client_id=c.id AND c.archived=0)) ON CONFLICT(session_id,mode) DO UPDATE SET client_id=excluded.client_id,payload=excluded.payload,updated_at=excluded.updated_at",[mode,JSON.stringify(clean),new Date().toISOString(),clientId,sessionId,mode]);
});}
export function removeSessionDraft(sessionId:string,mode:SessionDraftMode){return serial(async()=>{
 const db=await getDatabase();await db.runAsync('DELETE FROM journal_session_drafts WHERE session_id=? AND mode=?',[sessionId,mode]);
});}
