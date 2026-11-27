// Staged deletion coordinator. No production adapter or destructive UI is enabled.
// Only an authoritative server confirmation permits local erasure.
import {workspaceFileName} from '../db/workspace.ts';
export type DeletionRecord={version:2;owner:string;issuer:string;receipt:string;phase:'queued'|'pending'|'confirmed'};
type DeletionDeps={
 issuer:string;
 generateReceipt:()=>Promise<string>;
 read:()=>Promise<string|null>;
 write:(record:string)=>Promise<void>;
 clear:()=>Promise<void>;
 currentOwner:()=>Promise<string|null>;
 requestDeletion:(owner:string,receipt:string)=>Promise<'deleted'|'unknown'>;
 // Must be a trusted server result, not an expired session or a network failure.
 resolveDeletion:(receipt:string)=>Promise<'deleted'|'unknown'>;
 // Must stop writes, close connections, and cancel account notifications before returning.
 quiesce:(owner:string)=>Promise<void>;
 eraseDatabase:(file:string)=>Promise<void>;
 // Must never sign out another account; no-op when already signed out.
 finishSession:(owner:string)=>Promise<void>;
};
const receiptPattern=/^[0-9a-f]{64}$/;
function ownerId(owner:string){workspaceFileName(owner);return owner.toLowerCase();}
export function parseDeletionRecord(raw:string|null):DeletionRecord|null{
 if(raw===null)return null;
 const v:unknown=JSON.parse(raw);
 if(!v||typeof v!=='object'||Array.isArray(v))throw Error('Invalid deletion record');
 const x=v as Record<string,unknown>;
 if(Object.keys(x).length!==5||x.version!==2||typeof x.owner!=='string'||typeof x.issuer!=='string'||!x.issuer||typeof x.receipt!=='string'||!receiptPattern.test(x.receipt)||(x.phase!=='queued'&&x.phase!=='pending'&&x.phase!=='confirmed'))throw Error('Invalid deletion record');
 return {version:2,owner:ownerId(x.owner),issuer:x.issuer,receipt:x.receipt,phase:x.phase};
}
export function createDeletionCoordinator(deps:DeletionDeps){
 let running=false;
 function assertIssuer(record:DeletionRecord){if(record.issuer!==deps.issuer)throw Error('Deletion server changed');}
 async function exclusive<T>(fn:()=>Promise<T>):Promise<T>{
  if(running)throw Error('Deletion already in progress');
  running=true;try{return await fn();}finally{running=false;}
 }
 async function assertOwner(owner:string,allowSignedOut:boolean){
  const current=await deps.currentOwner();
  if(current===null&&allowSignedOut)return;
  if(current===null||ownerId(current)!==owner)throw Error('Account changed');
 }
 async function store(record:DeletionRecord){await deps.write(JSON.stringify(record));}
 async function cleanup(record:DeletionRecord){
  if(record.phase!=='confirmed')throw Error('Deletion not confirmed');
  await assertOwner(record.owner,true);
  await deps.quiesce(record.owner);
  await assertOwner(record.owner,true);
  await deps.eraseDatabase(workspaceFileName(record.owner));
  await deps.finishSession(record.owner);
  await deps.clear();
  return 'complete' as const;
 }
 return {
  // Workspace activation must be blocked while any record exists or cannot be read.
  async pending(){return parseDeletionRecord(await deps.read());},
  start(owner:string){return exclusive(async()=>{
   const id=ownerId(owner);
   if(parseDeletionRecord(await deps.read()))throw Error('Resolve previous deletion first');
   await assertOwner(id,false);
   const receipt=await deps.generateReceipt();
   if(!receiptPattern.test(receipt))throw Error('Invalid deletion receipt');
   const record:DeletionRecord={version:2,owner:id,issuer:deps.issuer,receipt,phase:'pending'};
   await store(record);
   await deps.quiesce(id);
   await assertOwner(id,false);
   if(await deps.requestDeletion(id,record.receipt)!=='deleted')return 'pending' as const;
   const confirmed:DeletionRecord={...record,phase:'confirmed'};
   await store(confirmed);
   return cleanup(confirmed);
  });},
  resume(){return exclusive(async()=>{
   const record=parseDeletionRecord(await deps.read());
   if(!record)return 'none' as const;
   assertIssuer(record);
   if(record.phase==='queued')throw Error('Cold deletion confirmation required');
   await assertOwner(record.owner,true);
   if(record.phase==='confirmed')return cleanup(record);
   await deps.quiesce(record.owner);
   await assertOwner(record.owner,true);
   if(await deps.resolveDeletion(record.receipt)!=='deleted')return 'pending' as const;
   const confirmed:DeletionRecord={...record,phase:'confirmed'};
   await store(confirmed);
   return cleanup(confirmed);
  });},
 };
}
