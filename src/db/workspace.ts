// A database scope is immutable for the lifetime of a JS runtime.
 // Pending operations from the previous screen cannot accidentally open another user's DB.
export function workspaceFileName(owner:string|null):string{
 if(owner===null)return 'trainote.db';
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(owner))throw Error('Invalid account identifier');
 return 'trainote-account-'+owner.toLowerCase()+'.db';
}
export type MaintenanceLease={readonly file:string;revoke:()=>void};
export function createWorkspaceLock(){
 let file:string|null=null;
 let cleanupFile:string|null=null;
 let maintenance:MaintenanceLease|null=null;
 let revoked=false;
 return {
  select(owner:string|null){if(maintenance)throw Error('Restart required after maintenance');if(cleanupFile)throw Error('Restart required after account cleanup');const next=workspaceFileName(owner);if(file&&file!==next)throw Error('Restart required before switching workspace');file=next;return next;},
  current(){return file;},
  reserveColdCleanup(owner:string){if(maintenance)throw Error('Maintenance already reserved');const next=workspaceFileName(owner);if(file)throw Error('Cold restart required before account cleanup');if(cleanupFile&&cleanupFile!==next)throw Error('Another account cleanup is reserved');cleanupFile=next;return next;},
  reserveColdMaintenance(owner:string|null):MaintenanceLease{
   const next=workspaceFileName(owner);
   if(file||cleanupFile||maintenance)throw Error('Cold restart required before maintenance');
   // Keep the reservation even after revocation: no stale callback may open a normal workspace.
   const lease=Object.freeze({file:next,revoke:()=>{revoked=true;}});
   maintenance=lease;return lease;
  },
  assertColdMaintenance(lease:MaintenanceLease){if(maintenance!==lease||revoked)throw Error('Maintenance lease revoked or invalid');return lease.file;},
  required(){if(maintenance)throw Error('Workspace blocked for maintenance');if(cleanupFile)throw Error('Workspace blocked for account cleanup');if(!file)throw Error('Workspace has not been selected');return file;},
 };
}
export const workspaceLock=createWorkspaceLock();
