import {parseDeletionRecord} from './deletionCoordinator.ts';
import {workspaceFileName,createWorkspaceLock} from '../db/workspace.ts';
// Staged adapter: only called during cold startup, after trusted confirmation.
// It cannot reopen a workspace in the same runtime, even after a failed erase.
export function createColdCleanup(lock:ReturnType<typeof createWorkspaceLock>,issuer:string,erase:(file:string)=>Promise<void>){
 return async(raw:string|null,currentOwner:string|null)=>{
  const record=parseDeletionRecord(raw);
  if(!record||record.phase!=='confirmed'||record.issuer!==issuer)throw Error('Account deletion not confirmed for this server');
  if(currentOwner!==null&&workspaceFileName(currentOwner)!==workspaceFileName(record.owner))throw Error('Account changed');
  const file=lock.reserveColdCleanup(record.owner);
  await erase(file);
 };
}
