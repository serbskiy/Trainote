import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {SCHEMA} from '../src/db/schema.ts';
import {clearCommittedDraft} from '../src/db/draftCommit.ts';
test('draft cleanup is atomic and scoped to the committed workout',async()=>{
 const db=new DatabaseSync(':memory:');
 try{
  db.exec("PRAGMA foreign_keys=ON;"+SCHEMA);
  db.exec("INSERT INTO clients(id,name,created_at,updated_at) VALUES('a','A','x','x'),('b','B','x','x'); INSERT INTO journal_drafts VALUES('a','{}','x'),('b','{}','x'); INSERT INTO journal_inbox_draft VALUES('inbox','a','{}','x');");
  const tx={run:async(sql,p)=>db.prepare(sql).run(...p)};
  db.exec('BEGIN');db.exec("INSERT INTO journal_sessions VALUES('s','a','2026-11-26','Test','fp','x')");
  await clearCommittedDraft(tx,{kind:'client',clientId:'a'});db.exec('ROLLBACK');
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM journal_sessions').get().n,0);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM journal_drafts').get().n,2);
  db.exec('BEGIN');db.exec("INSERT INTO journal_sessions VALUES('s','a','2026-11-26','Test','fp','x')");
  await clearCommittedDraft(tx,{kind:'client',clientId:'a'});db.exec('COMMIT');
  assert.deepEqual(db.prepare('SELECT client_id FROM journal_drafts').all().map(r=>r.client_id),['b']);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM journal_inbox_draft').get().n,1);
  db.exec("INSERT INTO journal_session_drafts VALUES('s','edit','a','{}','x'),('s','copy','a','{}','x')");
  await clearCommittedDraft(tx,{kind:'session',sessionId:'s',mode:'copy'});
  assert.deepEqual(db.prepare('SELECT mode FROM journal_session_drafts').all().map(r=>r.mode),['edit']);
  await clearCommittedDraft(tx,{kind:'inbox'});assert.equal(db.prepare('SELECT COUNT(*) AS n FROM journal_inbox_draft').get().n,0);
 }finally{db.close();}
});
