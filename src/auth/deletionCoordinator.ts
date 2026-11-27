// Staged deletion coordinator. No production adapter or destructive UI is enabled.
// Only an authoritative server confirmation permits local erasure.
import {workspaceFileName} from '../db/workspace.ts';
export type DeletionRecord={version:1;owner:string;phase:'pending'|'confirmed'};
type DeletionDeps={
 read:()=>Promise<string|null>;
 write:(record:string)=>Promise<void>;
 clear:()=>Promise<void>;
 currentOwner:()=>Promise<string|null>;
 requestDeletion:(owner:string)=>Promise<'deleted'|'unknown'>;
 // Must be a trusted server result, not an expired session or a network failure.
 resolveDeletion:(owner:string)=>Promise<'deleted'|'unknown'>;
 // Must stop writes, close connections, and cancel account notifications before returning.
 quiesce:(owner:string)=>Promise<void>;
 eraseDatabase:(file:string)=>Promise<void>;
 // Must never sign out another account; no-op when already signed out.
 finishSession:(owner:string)=>Promise<void>;
};
function ownerId(owner:string){workspaceFileName(owner);return owner.toLowerCase();}
export function parseDeletionRecord(raw:string|null):DeletionRecord|null{
 if(raw===null)return null;
 const v:unknown=JSON.parse(raw);
 if(!v||typeof v!=='object'||Array.isArray(v))throw Error('Invalid deletion record');
 const x=v as Record<string,unknown>;
 if(Object.keys(x).length!==3||x.version!==1||typeof x.owner!=='string'||(x.phase!=='pending'&&x.phase!=='confirmed'))throw Error('Invalid deletion record');
 return {version:1,owner:ownerId(x.owner),phase:x.phase};
}
export function createDeletionCoordinator(deps:DeletionDeps){
 let running=false;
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
   const record:DeletionRecord={version:1,owner:id,phase:'pending'};
   await store(record);
   await assertOwner(id,false);
   if(await deps.requestDeletion(id)!=='deleted')return 'pending' as const;
   const confirmed:DeletionRecord={...record,phase:'confirmed'};
   await store(confirmed);
   return cleanup(confirmed);
  });},
  resume(){return exclusive(async()=>{
   const record=parseDeletionRecord(await deps.read());
   if(!record)return 'none' as const;
   await assertOwner(record.owner,true);
   if(record.phase==='confirmed')return cleanup(record);
   if(await deps.resolveDeletion(record.owner)!=='deleted')return 'pending' as const;
   const confirmed:DeletionRecord={...record,phase:'confirmed'};
   await store(confirmed);
   return cleanup(confirmed);
  });},
 };
}
