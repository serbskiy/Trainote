import {test} from 'node:test';
import assert from 'node:assert/strict';
import {serializedConnection} from '../src/db/webConnection.ts';

function deferred(){let resolve;const promise=new Promise(r=>{resolve=r;});return {promise,resolve};}
for(const native of [true,false]){
 test(`SQLite ${native?'native':'web'}: transactions, direct writes and reads serialize; failed transaction releases queue`,async()=>{
  const trace=[],entered=deferred(),release=deferred();let active=false;
  const raw={
   async runAsync(sql){assert.equal(active,false,'outer write must wait for transaction');trace.push(sql);},
   async getAllAsync(){assert.equal(active,false,'outer read must wait for transaction');trace.push('read');return ['row'];},
   async withExclusiveTransactionAsync(task){assert.equal(native,true);return transaction(task);},
   async withTransactionAsync(task){assert.equal(native,false);return transaction(()=>task());},
  };
  const tx={async runAsync(sql){assert.equal(active,true);trace.push(sql);}};
  async function transaction(task){
   assert.equal(active,false,'no overlapping transactions');active=true;trace.push('begin');
   try{await task(tx);trace.push('commit');}catch(e){trace.push('rollback');throw e;}finally{active=false;}
  }
  const db=serializedConnection(raw,native);
  const a=db.withExclusiveTransactionAsync(async handle=>{assert.equal(handle,native?tx:raw);entered.resolve();await release.promise;throw Error('rollback');});
  const failed=assert.rejects(a,/rollback/);
  await entered.promise;
  const b=db.runAsync('create block');
  const c=db.withExclusiveTransactionAsync(async handle=>{assert.equal(handle,native?tx:raw);trace.push('reconcile');});
  const d=db.getAllAsync('SELECT');
  await Promise.resolve();assert.deepEqual(trace,['begin']);
  release.resolve();await failed;await Promise.all([b,c,d]);
  assert.deepEqual(trace,['begin','rollback','create block','begin','reconcile','commit','read']);assert.deepEqual(await d,['row']);
 });
}
test('native queued transaction can issue multiple raw statements without deadlocking',async()=>{
 const trace=[];const tx={async runAsync(sql){trace.push(sql);}};
 const raw={async withExclusiveTransactionAsync(task){await task(tx);trace.push('commit');},async runAsync(sql){trace.push(sql);}};
 const db=serializedConnection(raw,true);
 await Promise.all([db.withExclusiveTransactionAsync(async handle=>{await handle.runAsync('insert block');await handle.runAsync('reconcile debits');}),db.runAsync('save draft')]);
 assert.deepEqual(trace,['insert block','reconcile debits','commit','save draft']);
});
