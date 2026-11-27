// Auth events invalidate a maintenance reservation permanently for this runtime.
// No network calls inside an SDK auth callback.
import {workspaceFileName} from '../db/workspace.ts';
export function createMaintenanceAuthFence(expected:string,onRevoke:()=>void){
 const scope=workspaceFileName(expected);
 let invalid=false;
 function revoke(){if(!invalid){invalid=true;onRevoke();}}
 function matches(owner:string|null){
  if(owner===null)return false;
  try{return workspaceFileName(owner)===scope;}catch{return false;}
 }
 return {
  observe(event:string,owner:string|null){
   if(event==='SIGNED_OUT'||event==='PASSWORD_RECOVERY'||!matches(owner))revoke();
  },
  verify(owner:string|null){
   if(invalid||!matches(owner)){revoke();throw Error('Maintenance account changed');}
  },
  assert(){if(invalid)throw Error('Maintenance authorization revoked');},
  revoke,
 };
}
