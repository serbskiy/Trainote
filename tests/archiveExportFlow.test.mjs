import {test} from 'node:test';
import assert from 'node:assert/strict';
import {maintenanceIntentForFile} from '../src/auth/maintenanceScope.ts';
import {workspaceFileName} from '../src/db/workspace.ts';
import {shareArchiveOnce} from '../src/db/archiveExportFlow.ts';
const owner='11111111-1111-4111-8111-111111111111',issuer='https://example.test',key='a'.repeat(64);
test('maintenance request derives scope only from exact workspace filename and configured issuer',()=>{
 assert.deepEqual(maintenanceIntentForFile(workspaceFileName(owner),issuer),{version:1,owner,issuer});
 assert.deepEqual(maintenanceIntentForFile(workspaceFileName(null),null),{version:1,owner:null,issuer:null});
 for(const [file,server] of [[workspaceFileName(null),issuer],[workspaceFileName(owner),null],['../trainote.db',null],['trainote-account-bad.db',issuer],[workspaceFileName(owner),issuer+'/path']])assert.throws(()=>maintenanceIntentForFile(file,server));
});
test('archive sharing requires key confirmation before creating any file',async()=>{
 let exports=0;const draft={recoveryKey:key,exportFile:async()=>{exports++;return 'file';}};
 for(const [confirm,saved] of [[key,false],['b'.repeat(64),true]])await assert.rejects(()=>shareArchiveOnce(draft,confirm,saved,{aborted:false},()=>{},async()=>true,()=>{}),/Confirm/);
 assert.equal(exports,0);
});
test('archive sharing always removes completed temporary file on success, cancellation and share error',async()=>{
 for(const behavior of ['success','dismiss','error','cancel']){
  const token={aborted:false},removed=[];
  const draft={recoveryKey:key,exportFile:async()=>{if(behavior==='cancel')token.aborted=true;return 'file';}};
  const call=()=>shareArchiveOnce(draft,key,true,token,()=>{},async()=>{if(behavior==='error')throw Error('share failed');return behavior==='success';},f=>removed.push(f));
  if(behavior==='error'||behavior==='cancel')await assert.rejects(call);else assert.equal(await call(),behavior==='success');
  assert.deepEqual(removed,['file']);
 }
});
test('revoked export cannot share its completed file',async()=>{
 let revoked=false,shared=0,removed=0;
 await assert.rejects(()=>shareArchiveOnce({recoveryKey:key,exportFile:async()=>{revoked=true;return 'file';}},key,true,{aborted:false},()=>{if(revoked)throw Error('revoked');},async()=>{shared++;return true;},()=>{removed++;}),/revoked/);
 assert.equal(shared,0);assert.equal(removed,1);
});
