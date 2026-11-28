import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {SCHEMA} from '../src/db/schema.ts';
import {SCHEDULE_MIGRATION} from '../src/db/scheduleSchema.ts';
import {snapshot,replaceFromBackup,transferIntoEmptyWorkspace} from '../src/db/backupEngine.ts';
import {parseBackup,backupSummary} from '../src/utils/backup.ts';
test('backup round trip preserves records and rejects inconsistent data before replacement',async()=>{
 const db=new DatabaseSync(':memory:');
 const c={all:async(sql,p=[])=>db.prepare(sql).all(...p),run:async(sql,p=[])=>db.prepare(sql).run(...p)};
 try{
  db.exec('PRAGMA foreign_keys=ON;'+SCHEMA+SCHEDULE_MIGRATION);
  db.exec("INSERT INTO clients(id,name,created_at,updated_at) VALUES('a','A','x','x'); INSERT INTO schedule_events VALUES('e','Тренировка','personal','2026-11-25','10:00',60,NULL,'completed','x','x'); INSERT INTO schedule_participants VALUES('e','a'); INSERT INTO training_blocks VALUES('b','a','Блок',8,1,'2026-11-25',NULL,'2026-11-25 09:00:00',0); INSERT INTO block_debits VALUES('e','a','b'); INSERT INTO journal_sessions VALUES('j','a','2026-11-25','Тест','f','x'); INSERT INTO journal_exercises(id,session_id,position,raw,name) VALUES('x','j',0,'жим','жим');");
  const b=parseBackup(JSON.stringify(await snapshot(c)));
  assert.deepEqual(backupSummary(b),{clients:1,events:1,journal:1,blocks:1});
  const old=structuredClone(b);delete old.tables.clients[0].pinned;assert.equal(parseBackup(JSON.stringify(old)).tables.clients[0].pinned,0);
  delete old.tables.clients[0].training_format;assert.equal(parseBackup(JSON.stringify(old)).tables.clients[0].training_format,'unspecified');
  b.tables.clients[0].pinned=1;b.tables.clients[0].training_format='online';
  const invalid=structuredClone(b);invalid.tables.clients[0].training_format='invalid';assert.throws(()=>parseBackup(JSON.stringify(invalid)));
  db.exec("UPDATE clients SET name='Changed'");
  db.exec('BEGIN');await replaceFromBackup(c,b);db.exec('COMMIT');
  assert.deepEqual((await snapshot(c)).tables,b.tables);
  const bad=structuredClone(b);bad.tables.block_debits[0].client_id='missing';
  assert.throws(()=>parseBackup(JSON.stringify(bad)));
  assert.throws(()=>parseBackup(JSON.stringify({...b,version:999})));
  const duplicate=structuredClone(b);duplicate.tables.clients.push({...duplicate.tables.clients[0]});
  db.exec('BEGIN');await assert.rejects(()=>replaceFromBackup(c,duplicate));db.exec('ROLLBACK');
  assert.deepEqual((await snapshot(c)).tables,b.tables);
 }finally{db.close();}
});

test('version 2 preserves individual sets, accepts v1 and rejects broken set sequences',async()=>{
 const db=new DatabaseSync(':memory:');
 const c={all:async(sql,p=[])=>db.prepare(sql).all(...p),run:async(sql,p=[])=>db.prepare(sql).run(...p)};
 try{
  db.exec('PRAGMA foreign_keys=ON;'+SCHEMA+SCHEDULE_MIGRATION);
  db.exec("INSERT INTO clients(id,name,created_at,updated_at) VALUES('a','A','x','x'); INSERT INTO journal_sessions VALUES('j','a','2026-11-25','Тест','f','x'); INSERT INTO journal_exercises(id,session_id,position,raw,name,sets,ambiguous) VALUES('e','j',0,'Жим','Жим',2,0); INSERT INTO journal_sets VALUES('e',0,60,12),('e',1,80,8);");
  const b=parseBackup(JSON.stringify(await snapshot(c)));
  assert.equal(b.version,8);
  assert.deepEqual(b.tables.journal_sets.map(x=>[x.position,x.load,x.reps]),[[0,60,12],[1,80,8]]);
  const broken=structuredClone(b);broken.tables.journal_sets[1].position=3;assert.throws(()=>parseBackup(JSON.stringify(broken)));
  const missing=structuredClone(b);missing.tables.journal_sets=[];assert.throws(()=>parseBackup(JSON.stringify(missing)));
  const bad=structuredClone(b);bad.tables.journal_sets[0].exercise_id='missing';assert.throws(()=>parseBackup(JSON.stringify(bad)));
  db.exec('BEGIN');await replaceFromBackup(c,b);db.exec('COMMIT');
  assert.deepEqual((await snapshot(c)).tables,b.tables);
  db.exec("DELETE FROM journal_exercises WHERE id='e'");
  assert.equal(db.prepare('SELECT count(*) AS n FROM journal_sets').get().n,0);
  const legacy=await snapshot(c);legacy.version=1;delete legacy.tables.journal_sets;delete legacy.tables.workout_templates;delete legacy.tables.custom_exercises;delete legacy.tables.journal_drafts;delete legacy.tables.journal_session_drafts;delete legacy.tables.journal_inbox_draft;for(const e of legacy.tables.journal_exercises){delete e.load_unit;delete e.catalog_id;}
  assert.deepEqual(parseBackup(JSON.stringify(legacy)).tables.journal_sets,[]);
  const v2=await snapshot(c);v2.version=2;delete v2.tables.workout_templates;delete v2.tables.custom_exercises;delete v2.tables.journal_drafts;delete v2.tables.journal_session_drafts;delete v2.tables.journal_inbox_draft;for(const e of v2.tables.journal_exercises){delete e.load_unit;delete e.catalog_id;}assert.deepEqual(parseBackup(JSON.stringify(v2)).tables.workout_templates,[]);
 }finally{db.close();}
});

test('backup v5 preserves templates and rejects invalid template payloads',async()=>{
 const db=new DatabaseSync(':memory:');
 const c={all:async(sql,p=[])=>db.prepare(sql).all(...p),run:async(sql,p=[])=>db.prepare(sql).run(...p)};
 try{
  db.exec('PRAGMA foreign_keys=ON;'+SCHEMA+SCHEDULE_MIGRATION);
  const payload=JSON.stringify([{name:'Жим',sets:'3',reps:'10'}]);
  db.prepare('INSERT INTO workout_templates VALUES(?,?,?,?)').run('t','Верх',payload,'2026-11-26T10:00:00Z');
  const b=parseBackup(JSON.stringify(await snapshot(c)));
  assert.equal(b.version,8);assert.equal(b.tables.workout_templates[0].payload,payload);
  db.exec('DELETE FROM workout_templates');
  db.exec('BEGIN');await replaceFromBackup(c,b);db.exec('COMMIT');
  assert.deepEqual((await snapshot(c)).tables,b.tables);
  const invalid=structuredClone(b);invalid.tables.workout_templates[0].payload='[{"name":"Жим","sets":"0","reps":"10"}]';
  assert.throws(()=>parseBackup(JSON.stringify(invalid)));
 }finally{db.close();}
});

test('backup v5 includes custom exercise catalogue and accepts v3 without it',async()=>{
 const db=new DatabaseSync(':memory:');
 const c={all:async(sql,p=[])=>db.prepare(sql).all(...p),run:async(sql,p=[])=>db.prepare(sql).run(...p)};
 try{
  db.exec('PRAGMA foreign_keys=ON;'+SCHEMA+SCHEDULE_MIGRATION);
  db.prepare('INSERT INTO custom_exercises VALUES(?,?,?,?)').run('custom-a','Тяга специальная','Спина','["спец тяга"]');
  const b=parseBackup(JSON.stringify(await snapshot(c)));
  assert.equal(b.version,8);assert.equal(b.tables.custom_exercises.length,1);
  db.exec('BEGIN');await replaceFromBackup(c,b);db.exec('COMMIT');
  assert.deepEqual((await snapshot(c)).tables,b.tables);
  const v3=structuredClone(b);v3.version=3;delete v3.tables.custom_exercises;delete v3.tables.journal_drafts;delete v3.tables.journal_session_drafts;delete v3.tables.journal_inbox_draft;for(const e of v3.tables.journal_exercises){delete e.load_unit;delete e.catalog_id;}
  assert.deepEqual(parseBackup(JSON.stringify(v3)).tables.custom_exercises,[]);
  const invalid=structuredClone(b);invalid.tables.custom_exercises[0].aliases='[42]';assert.throws(()=>parseBackup(JSON.stringify(invalid)));
 }finally{db.close();}
});

test('backup rejects duplicate primary keys and invalid load units before restore',async()=>{
 const db=new DatabaseSync(':memory:');
 const c={all:async(sql,p=[])=>db.prepare(sql).all(...p),run:async(sql,p=[])=>db.prepare(sql).run(...p)};
 try{
  db.exec('PRAGMA foreign_keys=ON;'+SCHEMA+SCHEDULE_MIGRATION);
  const b=await snapshot(c);
  b.tables.custom_exercises.push({id:'custom-a',name:'Спецтяга',muscle_group:'Спина',aliases:'[]'},{id:'custom-a',name:'Спецжим',muscle_group:'Грудь',aliases:'[]'});
  assert.throws(()=>parseBackup(JSON.stringify(b)));
 }finally{db.close();}
});

test('backup v5 preserves drafts and units; v4 restores unspecified units',async()=>{
 const db=new DatabaseSync(':memory:');
 const c={all:async(sql,p=[])=>db.prepare(sql).all(...p),run:async(sql,p=[])=>db.prepare(sql).run(...p)};
 try{
  db.exec('PRAGMA foreign_keys=ON;'+SCHEMA+SCHEDULE_MIGRATION);
  db.exec("INSERT INTO clients(id,name,created_at,updated_at) VALUES('a','A','x','x'); INSERT INTO journal_sessions VALUES('s','a','2026-11-25','Тест','fp','x'); INSERT INTO journal_exercises(id,session_id,position,raw,name,load,sets,reps,ambiguous,load_unit) VALUES('e','s',0,'Жим','Жим',135,3,10,0,'lb');");
  const payload=JSON.stringify({date:'2026-11-26',title:'Тренировка',rows:[{name:'Тяга',raw:'',load:'',sets:'3',reps:'',unit:'kg'}]});
  db.prepare('INSERT INTO journal_drafts VALUES(?,?,?)').run('a',payload,'2026-11-26T10:00:00Z');
  const b=parseBackup(JSON.stringify(await snapshot(c)));assert.equal(b.tables.journal_exercises[0].load_unit,'lb');assert.equal(b.tables.journal_drafts[0].payload,payload);
  db.exec('BEGIN');await replaceFromBackup(c,b);db.exec('COMMIT');assert.deepEqual((await snapshot(c)).tables,b.tables);
  const v4=structuredClone(b);v4.version=4;delete v4.tables.journal_drafts;delete v4.tables.journal_session_drafts;delete v4.tables.journal_inbox_draft;delete v4.tables.journal_exercises[0].load_unit;delete v4.tables.journal_exercises[0].catalog_id;
  const legacy=parseBackup(JSON.stringify(v4));assert.equal(legacy.tables.journal_exercises[0].load_unit,'unspecified');assert.deepEqual(legacy.tables.journal_drafts,[]);
  const invalid=structuredClone(b);invalid.tables.journal_exercises[0].load_unit='unknown';assert.throws(()=>parseBackup(JSON.stringify(invalid)));
  const invalidDraft=structuredClone(b);invalidDraft.tables.journal_drafts[0].client_id='other';assert.throws(()=>parseBackup(JSON.stringify(invalidDraft)));
 }finally{db.close();}
});

test('transfer into empty workspace never overwrites existing records',async()=>{
 const db=new DatabaseSync(':memory:');
 const c={all:async(sql,p=[])=>db.prepare(sql).all(...p),run:async(sql,p=[])=>db.prepare(sql).run(...p)};
 try{
  db.exec('PRAGMA foreign_keys=ON;'+SCHEMA+SCHEDULE_MIGRATION);
  const input=await snapshot(c);
  input.tables.clients.push({id:'source',name:'Источник',phone:null,telegram:null,email:null,goal:null,notes:null,avatar_color:null,archived:0,pinned:0,training_format:'offline',created_at:'x',updated_at:'x'});
  db.exec('BEGIN');await transferIntoEmptyWorkspace(c,input);db.exec('COMMIT');
  assert.equal(db.prepare('SELECT name FROM clients').get().name,'Источник');
  const next=structuredClone(input);next.tables.clients[0].name='Новая копия';
  db.exec('BEGIN');await assert.rejects(transferIntoEmptyWorkspace(c,next),/не пустое/);db.exec('ROLLBACK');
  assert.equal(db.prepare('SELECT name FROM clients').get().name,'Источник');
 }finally{db.close();}
});

test('v6 preserves edit and repeat drafts independently; v5 has no session drafts',async()=>{
 const db=new DatabaseSync(':memory:');
 const c={all:async(sql,p=[])=>db.prepare(sql).all(...p),run:async(sql,p=[])=>db.prepare(sql).run(...p)};
 try{
  db.exec('PRAGMA foreign_keys=ON;'+SCHEMA+SCHEDULE_MIGRATION);
  db.exec("INSERT INTO clients(id,name,created_at,updated_at) VALUES('a','A','x','x'),('b','B','x','x'); INSERT INTO journal_sessions VALUES('s','a','2026-11-25','Тест','fp','x');");
  const payload=JSON.stringify({date:'2026-11-26',title:'Тренировка',rows:[{name:'Жим',raw:'',load:'',sets:'3',reps:'10',unit:'kg'}]});
  db.prepare('INSERT INTO journal_session_drafts VALUES(?,?,?,?,?)').run('s','edit','a',payload,'x');
  db.prepare('INSERT INTO journal_session_drafts VALUES(?,?,?,?,?)').run('s','copy','a',payload,'x');
  const b=parseBackup(JSON.stringify(await snapshot(c)));assert.equal(b.version,8);assert.equal(b.tables.journal_session_drafts.length,2);
  db.exec('BEGIN');await replaceFromBackup(c,b);db.exec('COMMIT');assert.deepEqual((await snapshot(c)).tables,b.tables);
  const v5=structuredClone(b);v5.version=5;delete v5.tables.journal_session_drafts;delete v5.tables.journal_inbox_draft;assert.deepEqual(parseBackup(JSON.stringify(v5)).tables.journal_session_drafts,[]);
  const invalid=structuredClone(b);invalid.tables.journal_session_drafts.find(r=>r.mode==='copy').client_id='b';assert.throws(()=>parseBackup(JSON.stringify(invalid)));
 }finally{db.close();}
});

test('quick entry draft round trip and v6 compatibility',async()=>{
 const db=new DatabaseSync(':memory:');
 const c={all:async(sql,p=[])=>db.prepare(sql).all(...p),run:async(sql,p=[])=>db.prepare(sql).run(...p)};
 try{
  db.exec('PRAGMA foreign_keys=ON;'+SCHEMA+SCHEDULE_MIGRATION);
  const payload=JSON.stringify({date:'2026-11-26',title:'Тренировка',rows:[{name:'Жим',raw:'',load:'',sets:'3',reps:''}]});
  db.prepare('INSERT INTO journal_inbox_draft VALUES(?,?,?,?)').run('inbox',null,payload,'x');
  const b=parseBackup(JSON.stringify(await snapshot(c)));assert.equal(b.version,8);assert.equal(b.tables.journal_inbox_draft[0].payload,payload);
  db.exec('BEGIN');await replaceFromBackup(c,b);db.exec('COMMIT');assert.deepEqual((await snapshot(c)).tables,b.tables);
  const v6=structuredClone(b);v6.version=6;delete v6.tables.journal_inbox_draft;assert.deepEqual(parseBackup(JSON.stringify(v6)).tables.journal_inbox_draft,[]);
  const invalid=structuredClone(b);invalid.tables.journal_inbox_draft[0].client_id='unknown';assert.throws(()=>parseBackup(JSON.stringify(invalid)));
 }finally{db.close();}
});

test('v8 retains exercise identity and v7 preserves unlinked history',async()=>{
 const db=new DatabaseSync(':memory:');
 const c={all:async(sql,p=[])=>db.prepare(sql).all(...p),run:async(sql,p=[])=>db.prepare(sql).run(...p)};
 try{
  db.exec('PRAGMA foreign_keys=ON;'+SCHEMA+SCHEDULE_MIGRATION);
  db.exec("INSERT INTO clients(id,name,created_at,updated_at) VALUES('a','A','x','x'); INSERT INTO journal_sessions VALUES('s','a','2026-11-25','Test','fp','x'); INSERT INTO journal_exercises(id,session_id,position,raw,name,load,sets,reps,ambiguous,load_unit,catalog_id) VALUES('e','s',0,'Жим','Старое имя',60,3,10,0,'kg','custom-deleted');");
  const b=parseBackup(JSON.stringify(await snapshot(c)));
  assert.equal(b.tables.journal_exercises[0].catalog_id,'custom-deleted');
  db.exec('BEGIN');await replaceFromBackup(c,b);db.exec('COMMIT');assert.deepEqual((await snapshot(c)).tables,b.tables);
  const v7=structuredClone(b);v7.version=7;delete v7.tables.journal_exercises[0].catalog_id;
  assert.equal(parseBackup(JSON.stringify(v7)).tables.journal_exercises[0].catalog_id,null);
  const invalid=structuredClone(b);invalid.tables.journal_exercises[0].catalog_id='';assert.throws(()=>parseBackup(JSON.stringify(invalid)));
 }finally{db.close();}
});

test('catalogue localization must not invalidate a previously valid custom exercise backup',async()=>{
 const db=new DatabaseSync(':memory:');
 const c={all:async(sql,p=[])=>db.prepare(sql).all(...p),run:async(sql,p=[])=>db.prepare(sql).run(...p)};
 try{
  db.exec('PRAGMA foreign_keys=ON;'+SCHEMA+SCHEDULE_MIGRATION);
  db.prepare('INSERT INTO custom_exercises VALUES(?,?,?,?)').run('custom-arnold','Жим Арнольда с гантелями','Плечи','[]');
  const b=parseBackup(JSON.stringify(await snapshot(c)));
  assert.equal(b.tables.custom_exercises[0].id,'custom-arnold');
  db.exec('BEGIN');await replaceFromBackup(c,b);db.exec('COMMIT');
  assert.deepEqual((await snapshot(c)).tables.custom_exercises,b.tables.custom_exercises);
  const invalid=structuredClone(b);invalid.tables.custom_exercises.push({...b.tables.custom_exercises[0],id:'custom-duplicate'});assert.throws(()=>parseBackup(JSON.stringify(invalid)));
 }finally{db.close();}
});

test('restore rejects composite uniqueness conflicts in preflight before writing',async()=>{
 const db=new DatabaseSync(':memory:');
 try{
  db.exec('PRAGMA foreign_keys=ON;'+SCHEMA+SCHEDULE_MIGRATION);
  db.exec("INSERT INTO clients(id,name,created_at,updated_at) VALUES('a','A','x','x'); INSERT INTO schedule_events VALUES('e','Тренировка','personal','2026-11-25','10:00',60,NULL,'scheduled','x','x'); INSERT INTO schedule_participants VALUES('e','a'); INSERT INTO schedule_block_rules VALUES('e',1); INSERT INTO journal_sessions VALUES('j','a','2026-11-25','Тест','fp','x');");
  const c={all:async(sql,p=[])=>db.prepare(sql).all(...p),run:async(sql,p=[])=>db.prepare(sql).run(...p)};
  const b=await snapshot(c),duplicateSession=structuredClone(b),duplicateRule=structuredClone(b);
  duplicateSession.tables.journal_sessions.push({...b.tables.journal_sessions[0],id:'j2'});
  duplicateRule.tables.schedule_block_rules.push({...b.tables.schedule_block_rules[0],counted:0});
  assert.throws(()=>parseBackup(JSON.stringify(duplicateSession)),/отпечатка/);
  assert.throws(()=>parseBackup(JSON.stringify(duplicateRule)),/правило списания/);
  assert.deepEqual((await snapshot(c)).tables,b.tables);
 }finally{db.close();}
});

test('personal template backup retains ownership and rejects orphan template',async()=>{
 const db=new DatabaseSync(':memory:');const c={all:async(sql,p=[])=>db.prepare(sql).all(...p),run:async(sql,p=[])=>db.prepare(sql).run(...p)};
 try{db.exec('PRAGMA foreign_keys=ON;'+SCHEMA+SCHEDULE_MIGRATION);db.exec("INSERT INTO clients(id,name,created_at,updated_at) VALUES('a','A','x','x')");const payload=JSON.stringify({version:1,clientId:'a',rows:[{name:'Жим',sets:'3',reps:'10'}]});db.prepare('INSERT INTO workout_templates VALUES(?,?,?,?)').run('t','Верх',payload,'x');const b=parseBackup(JSON.stringify(await snapshot(c)));assert.equal(b.tables.workout_templates[0].payload,payload);db.exec('BEGIN');await replaceFromBackup(c,b);db.exec('COMMIT');assert.equal(db.prepare('SELECT payload FROM workout_templates').get().payload,payload);const orphan=structuredClone(b);orphan.tables.clients=[];assert.throws(()=>parseBackup(JSON.stringify(orphan)),/подопечного шаблона/);}finally{db.close();}
});
