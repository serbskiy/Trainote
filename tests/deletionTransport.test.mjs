import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createDeletionTransport} from '../src/auth/deletionTransport.ts';
const receipt='a'.repeat(64);
test('deletion transport sends confirmation and receipt but never owner or password',async()=>{
 const calls=[];
 const t=createDeletionTransport('https://example.test/','public',async(url,init)=>{calls.push({url,init});return Response.json({code:'account_deleted'});});
 assert.equal(await t.request(receipt,'access'),'deleted');
 assert.equal(await t.status(receipt),'deleted');
 assert.equal(calls[0].url,'https://example.test/functions/v1/delete-account');
 assert.deepEqual(JSON.parse(calls[0].init.body),{confirm:'delete-my-account',receipt});
 assert.equal(calls[0].init.headers.authorization,'Bearer access');
 assert.equal(calls[0].init.redirect,'error');
 assert.deepEqual(JSON.parse(calls[1].init.body),{action:'status',receipt});
 assert.equal(calls[1].init.headers.authorization,undefined);
});
test('only explicit HTTP 200 confirmation permits cleanup',async()=>{
 for(const [body,status] of [[{code:'account_deleted'},401],[{code:'pending'},200],[{code:'unknown'},200],[{code:'account_deleted',owner:'x'},200],[null,200]]){
  const t=createDeletionTransport('https://example.test','public',async()=>Response.json(body,{status}));
  assert.equal(await t.status(receipt),'unknown');
 }
 const t=createDeletionTransport('https://example.test','public',async()=>{throw Error('offline');});
 await assert.rejects(t.status(receipt),/offline/);
 await assert.rejects(t.status('invalid'),/Invalid deletion receipt/);
});
