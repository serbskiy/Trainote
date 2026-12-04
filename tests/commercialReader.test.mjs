import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createCommercialReader} from '../src/auth/commercialReader.ts';
import {commercialAccess} from '../src/auth/commercialAccess.ts';
const a='11111111-1111-4111-8111-111111111111',b='22222222-2222-4222-8222-222222222222',grant={owner:a,features:['cloud_sync'],validUntil:2000};
test('commercial grant requires matching verified owner and valid expiry',async()=>{
 const reader=createCommercialReader({owner:async()=>a,read:async()=>grant},()=>1000);
 const g=await reader.refresh(a);assert.deepEqual(g,grant);
 assert.equal(commercialAccess('cloud_sync',a,g,1000),true);
 assert.equal(commercialAccess('multi_device',a,g,1000),false);
 assert.equal(commercialAccess('cloud_sync',b,g,1000),false);
 assert.equal(commercialAccess('cloud_sync',a,g,2000),false);
 assert.equal(await reader.refresh(b),null);
});
test('commercial read fails closed on absent, expired, malformed or other-owner grants',async()=>{
 for(const raw of [null,{...grant,validUntil:1000},{...grant,features:['bad']},{...grant,owner:b}]){
  assert.equal(await createCommercialReader({owner:async()=>a,read:async()=>raw},()=>1000).refresh(a),null);
 }
 assert.equal(await createCommercialReader({owner:async()=>a,read:async()=>{throw Error('offline');}},()=>1000).refresh(a),null);
});
test('account change during grant retrieval cannot publish previous grant',async()=>{
 let owner=a;
 const reader=createCommercialReader({owner:async()=>owner,read:async()=>{owner=b;return grant;}},()=>1000);
 assert.equal(await reader.refresh(a),null);
});
test('invalidation and superseded requests reject delayed grant results',async()=>{
 let resolve,started;const ready=new Promise(r=>{started=r;});
 const reader=createCommercialReader({owner:async()=>a,read:()=>{started();return new Promise(r=>{resolve=r;});}},()=>1000);
 const first=reader.refresh(a);await ready;reader.invalidate();resolve(grant);assert.equal(await first,null);
});
