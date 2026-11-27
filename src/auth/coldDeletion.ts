// Cold deletion workflow: queued intent can be cancelled; dispatched intent cannot
// be cleared without confirmation. No deletion or DB opening in the live workspace.
import {parseDeletionRecord,type DeletionRecord} from './deletionCoordinator.ts';
import {workspaceFileName,createWorkspaceLock} from '../db/workspace.ts';
type Storage={read:()=>Promise<string|null>;write:(raw:string)=>Promise<void>;clear:()=>Promise<void>};
type Identity={owner:string;token:string};
type Deps={issuer:string;storage:Storage;lock:ReturnType<typeof createWorkspaceLock>;receipt:()=>Promise<string>;currentOwner:()=>Promise<string|null>;verifiedOwner:()=>Promise<string>;blockers:()=>Promise<boolean>;reauth:(owner:string,password:string)=>Promise<Identity>;request:(receipt:string,token:string)=>Promise<'deleted'|'unknown'>;status:(receipt:string)=>Promise<'deleted'|'unknown'>;quiesce:()=>Promise<void>;erase:(file:string)=>Promise<void>;finishSession:(owner:string)=>Promise<void>};
export function createColdDeletion(deps:Deps){
 let running=false;
 async function exclusive<T>(work:()=>Promise<T>){
  if(running)throw Error('Deletion already running');running=true;try{return await work();}finally{running=false;}
 }
 async function record(){
  const r=parseDeletionRecord(await deps.storage.read());
  if(r&&r.issuer!==deps.issuer)throw Error('Deletion issuer changed');
  return r;
 }
 async function assertOwner(owner:string,allowNone:boolean){
  const current=await deps.currentOwner();
  if(current===null&&allowNone)return;
  if(current===null||workspaceFileName(current)!==workspaceFileName(owner))throw Error('Deletion account changed');
 }
 const save=(r:DeletionRecord)=>deps.storage.write(JSON.stringify(r));
 async function clean(r:DeletionRecord){
  if(r.phase!=='confirmed')throw Error('Server confirmation required');
  await assertOwner(r.owner,true);
  const file=deps.lock.reserveColdCleanup(r.owner);
  await deps.quiesce();await assertOwner(r.owner,true);
  await deps.erase(file);await deps.finishSession(r.owner);
  await deps.storage.clear();return 'complete' as const;
 }
 return {
  queue(){return exclusive(async()=>{
   if(await record()||await deps.blockers())throw Error('Another operation pending');
   const owner=(await deps.verifiedOwner()).toLowerCase();
   if(deps.lock.current()!==workspaceFileName(owner))throw Error('Wrong workspace');
   await assertOwner(owner,false);
   const receipt=await deps.receipt();
   const intent=parseDeletionRecord(JSON.stringify({version:2,owner,issuer:deps.issuer,receipt,phase:'queued'}));
   if(!intent||await record()||await deps.blockers())throw Error('Deletion unavailable');
   await assertOwner(owner,false);
   await save(intent);
  });},
  inspect(){return exclusive(async()=>{const r=await record();return r?.phase??'none';});},
  cancelQueued(){return exclusive(async()=>{
   const r=await record();if(!r||r.phase!=='queued')throw Error('Dispatched deletion cannot be cancelled');
   if(deps.lock.current())throw Error('Cold restart required');
   await deps.storage.clear();
  });},
  advance(password?:string){return exclusive(async()=>{
   const r=await record();if(!r)return 'none' as const;
   if(deps.lock.current())throw Error('Cold restart required');
   await assertOwner(r.owner,true);
   deps.lock.reserveColdCleanup(r.owner);
   if(r.phase==='confirmed')return clean(r);
   if(r.phase==='pending'&&await deps.status(r.receipt)==='deleted'){
    const confirmed:DeletionRecord={...r,phase:'confirmed'};await save(confirmed);return clean(confirmed);
   }
   if(!password)return r.phase;
   if(await deps.blockers())throw Error('Deletion blocked by another operation');
   await assertOwner(r.owner,false);
   const identity=await deps.reauth(r.owner,password);
   if(workspaceFileName(identity.owner)!==workspaceFileName(r.owner)||!identity.token)throw Error('Wrong reauthenticated account');
   await deps.quiesce();await assertOwner(r.owner,false);
   if(await deps.blockers())throw Error('Deletion blocked by another operation');
   // Record dispatch BEFORE any request, retaining same receipt on retries.
   const pending:DeletionRecord={...r,phase:'pending'};
   await save(pending);await assertOwner(r.owner,false);
   if(await deps.request(r.receipt,identity.token)!=='deleted')return 'pending' as const;
   const confirmed:DeletionRecord={...r,phase:'confirmed'};await save(confirmed);return clean(confirmed);
  });},
 };
}
