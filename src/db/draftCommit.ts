// Draft cleanup must commit in the same transaction as the saved workout.
export type DraftKey={kind:'client';clientId:string}|{kind:'session';sessionId:string;mode:'edit'|'copy'}|{kind:'inbox'};
type Connection={run:(sql:string,params:string[])=>Promise<unknown>};
export async function clearCommittedDraft(db:Connection,key:DraftKey){
 switch(key.kind){
  case 'client':await db.run('DELETE FROM journal_drafts WHERE client_id=?',[key.clientId]);break;
  case 'session':await db.run('DELETE FROM journal_session_drafts WHERE session_id=? AND mode=?',[key.sessionId,key.mode]);break;
  case 'inbox':await db.run('DELETE FROM journal_inbox_draft WHERE id=?',['inbox']);break;
 }
}
