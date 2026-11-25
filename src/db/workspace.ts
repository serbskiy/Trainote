// A database scope is immutable for the lifetime of a JS runtime.
 // Pending operations from the previous screen cannot accidentally open another user's DB.
export function workspaceFileName(owner:string|null):string{
 if(owner===null)return 'trainote.db';
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(owner))throw Error('Invalid account identifier');
 return 'trainote-account-'+owner.toLowerCase()+'.db';
}
export function createWorkspaceLock(){
 let file:string|null=null;
 return {
  select(owner:string|null){const next=workspaceFileName(owner);if(file&&file!==next)throw Error('Restart required before switching workspace');file=next;return next;},
  current(){return file;},
  required(){if(!file)throw Error('Workspace has not been selected');return file;},
 };
}
export const workspaceLock=createWorkspaceLock();
