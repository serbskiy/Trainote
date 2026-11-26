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
