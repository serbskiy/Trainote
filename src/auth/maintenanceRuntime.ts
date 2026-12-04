// Native startup adapter; auth proof is server verified, not merely cached session data.
import {Platform} from 'react-native';
import {supabase,authMisconfigured,authIssuer} from './client';
import {maintenanceStorage} from './maintenanceStorage';
import {deletionStorage} from './deletionStorage';
import {recoveryPending} from './recoveryState';
import {createMaintenanceStartup,identityMatches,type MaintenanceIntent,type MaintenanceIdentity} from './maintenanceStartup';
import {createMaintenanceAuthFence} from './maintenanceAuthFence';
import {workspaceLock,workspaceFileName} from '../db/workspace';
export function createNativeMaintenanceRuntime(intent:MaintenanceIntent,onRevoked:()=>void){
 if(Platform.OS==='web'||authMisconfigured)throw Error('Maintenance unavailable');
 let stopped=false;
 let revokeController=()=>{};
 const fence=intent.owner===null?null:createMaintenanceAuthFence(intent.owner,()=>{revokeController();onRevoked();});
 const client=supabase;
 const subscription=client?.auth.onAuthStateChange((event,session)=>{
  fence?.observe(event,session?.user.id??null);
 }).data.subscription;
 async function verify():Promise<MaintenanceIdentity>{
  if(stopped)return {kind:'unavailable'};
  if(!client)return intent.owner===null?{kind:'standalone'}:{kind:'unavailable'};
  if(!fence||!authIssuer||authIssuer!==intent.issuer)return {kind:'unavailable'};
  fence.assert();
  const {data,error}=await client.auth.getUser();
  if(error||!data.user||stopped)return {kind:'unavailable'};
  fence.verify(data.user.id);
  return {kind:'account',owner:data.user.id,issuer:authIssuer};
 }
 const blockers=async()=>stopped||await deletionStorage.read()!==null||await recoveryPending();
 const controller=createMaintenanceStartup(workspaceLock,maintenanceStorage,verify,blockers);
 function assertCurrent(){if(stopped||workspaceLock.current()!==workspaceFileName(intent.owner))throw Error('Workspace unavailable');fence?.assert();}
 revokeController=controller.revoke;
 return {
  controller,
  assertCurrent,
  async verifyCurrent(){assertCurrent();if(await blockers()||!identityMatches(intent,await verify())||await blockers())throw Error('Workspace unavailable');assertCurrent();},
  dispose(){stopped=true;controller.revoke();subscription?.unsubscribe();},
 };
}
