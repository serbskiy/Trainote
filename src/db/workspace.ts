// A database scope is immutable for the lifetime of a JS runtime.
 // Pending operations from the previous screen cannot accidentally open another user's DB.
export function workspaceFileName(owner:string|null):string{
 if(owner===null)return 'trainote.db';
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(owner))throw Error('Invalid account identifier');
 return 'trainote-account-'+owner.toLowerCase()+'.db';
}
export function createWorkspaceLock(){
 let file:string|null=null;
 let cleanupFile:string|null=null;
 return {
  select(owner:string|null){if(cleanupFile)throw Error('Restart required after account cleanup');const next=workspaceFileName(owner);if(file&&file!==next)throw Error('Restart required before switching workspace');file=next;return next;},
  current(){return file;},
  reserveColdCleanup(owner:string){const next=workspaceFileName(owner);if(file)throw Error('Cold restart required before account cleanup');if(cleanupFile&&cleanupFile!==next)throw Error('Another account cleanup is reserved');cleanupFile=next;return next;},
  required(){if(cleanupFile)throw Error('Workspace blocked for account cleanup');if(!file)throw Error('Workspace has not been selected');return file;},
 };
}
export const workspaceLock=createWorkspaceLock();
