// Persist only the destination scope, not the archive file or recovery key.
// A marker is never authority to open an account database.
import {workspaceFileName,createWorkspaceLock,type MaintenanceLease} from '../db/workspace.ts';
export type MaintenanceIntent={version:1;owner:string|null;issuer:string|null};
export type MaintenanceIdentity={kind:'standalone'}|{kind:'account';owner:string;issuer:string}|{kind:'unavailable'};
type Storage={read:()=>Promise<string|null>;write:(raw:string)=>Promise<void>;clear:()=>Promise<void>};
function issuer(value:unknown):value is string{
 if(typeof value!=='string'||!value||value.length>512)return false;
 try{const u=new URL(value);return (u.protocol==='https:'||u.protocol==='http:')&&u.origin===value&&!u.username&&!u.password;}catch{return false;}
}
export function parseMaintenanceIntent(raw:string|null):MaintenanceIntent|null{
 if(raw===null)return null;
 const x:unknown=JSON.parse(raw);
 if(!x||typeof x!=='object'||Array.isArray(x))throw Error('Invalid maintenance intent');
 const r=x as Record<string,unknown>;
 if(Object.keys(r).length!==3||r.version!==1)throw Error('Invalid maintenance intent');
 if(r.owner===null&&r.issuer===null)return {version:1,owner:null,issuer:null};
 if(typeof r.owner!=='string'||!issuer(r.issuer))throw Error('Invalid maintenance intent');
 workspaceFileName(r.owner);
 return {version:1,owner:r.owner.toLowerCase(),issuer:r.issuer};
}
export function identityMatches(intent:MaintenanceIntent,identity:MaintenanceIdentity){
 if(identity.kind==='standalone')return intent.owner===null&&intent.issuer===null;
 if(identity.kind!=='account'||intent.owner===null||intent.issuer!==identity.issuer)return false;
 try{return workspaceFileName(intent.owner)===workspaceFileName(identity.owner);}catch{return false;}
}
export function createMaintenanceStartup(lock:ReturnType<typeof createWorkspaceLock>,storage:Storage,verify:()=>Promise<MaintenanceIdentity>,readBlockers:()=>Promise<boolean>){
 let busy=false,revoked=false,lease:MaintenanceLease|null=null;
 let active:MaintenanceIntent|null=null;
 function revoke(){revoked=true;lease?.revoke();}
 async function exclusive<T>(work:()=>Promise<T>){if(busy)throw Error('Maintenance operation already running');busy=true;try{return await work();}finally{busy=false;}}
 async function verifyIntent(intent:MaintenanceIntent){
  if(revoked||await readBlockers())throw Error('Maintenance blocked');
  const identity=await verify();
  if(revoked||!identityMatches(intent,identity)||await readBlockers()||revoked)throw Error('Maintenance identity changed or unavailable');
 }
 return {
  revoke,
  // Called from the normal workspace only, after explicit user request.
  request(intent:MaintenanceIntent){return exclusive(async()=>{
   const record=parseMaintenanceIntent(JSON.stringify(intent));
   if(!record||lock.current()!==workspaceFileName(record.owner))throw Error('Wrong workspace');
   await verifyIntent(record);
   if(await storage.read()!==null)throw Error('Maintenance already pending');
   await verifyIntent(record);
   await storage.write(JSON.stringify(record));
  });},
  // Called before any normal workspace selection.
  startup(){return exclusive(async()=>{
   const intent=parseMaintenanceIntent(await storage.read());
   if(!intent)return {kind:'normal' as const};
   await verifyIntent(intent);
   lease=lock.reserveColdMaintenance(intent.owner);
   active=intent;
   return {kind:'maintenance' as const,intent:{...intent},lease};
  });},
  assertActive(candidate:MaintenanceLease){
   if(revoked||!active||lease!==candidate)throw Error('Maintenance revoked');
   return lock.assertColdMaintenance(candidate);
  },
  async reverify(candidate:MaintenanceLease){
   if(revoked||!active||lease!==candidate)throw Error('Maintenance revoked');
   try{await verifyIntent(active);lock.assertColdMaintenance(candidate);}catch(error){revoke();throw error;}
  },
  // Caller must await completion/rollback of all archive operations first.
  // Even after marker removal the reserved workspace cannot be reopened until restart.
  finish(candidate:MaintenanceLease){return exclusive(async()=>{
   if(!active||lease!==candidate)throw Error('Invalid maintenance lease');
   revoke();
   const current=parseMaintenanceIntent(await storage.read());
   if(!current||JSON.stringify(current)!==JSON.stringify(active))throw Error('Maintenance intent changed');
   await storage.clear();
  });},
 };
}
