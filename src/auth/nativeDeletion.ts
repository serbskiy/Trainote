import {File} from 'expo-file-system';
import {deleteDatabaseAsync,defaultDatabaseDirectory} from 'expo-sqlite';
import {supabase,authIssuer,createDeletionReauthClient} from './client';
import {nativeDeletionEnabled} from './deletionFeature';
import {deletionStorage,generateDeletionReceipt} from './deletionStorage';
import {maintenanceStorage} from './maintenanceStorage';
import {recoveryPending} from './recoveryState';
import {createDeletionTransport} from './deletionTransport';
import {boundedFetch} from './network';
import {createColdDeletion} from './coldDeletion';
import {eraseAccountDatabase} from './accountDatabaseFiles';
import {workspaceLock} from '../db/workspace';
import {clearLocalReminders} from '../utils/localReminders';
function build(){
 const client=supabase,issuer=authIssuer,key=process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
 if(!nativeDeletionEnabled||!client||!issuer||!key)throw Error('Deletion unavailable');
 const transport=createDeletionTransport(issuer,key,boundedFetch);
 async function currentOwner(){
  const {data,error}=await client!.auth.getSession();if(error)throw Error('Session unavailable');return data.session?.user.id??null;
 }
 return createColdDeletion({
  issuer,storage:deletionStorage,lock:workspaceLock,receipt:generateDeletionReceipt,currentOwner,
  async verifiedOwner(){const {data,error}=await client.auth.getUser();if(error||!data.user)throw Error('Account unavailable');return data.user.id;},
  blockers:async()=>await maintenanceStorage.read()!==null||await recoveryPending(),
  async reauth(owner,password){
   const {data,error}=await client.auth.getUser();
   if(error||data.user?.id.toLowerCase()!==owner||!data.user.email)throw Error('Account unavailable');
   const isolated=createDeletionReauthClient();
   const result=await isolated.auth.signInWithPassword({email:data.user.email,password});
   if(result.error||!result.data.session||result.data.user?.id.toLowerCase()!==owner)throw Error('Password verification failed');
   return {owner:result.data.user.id,token:result.data.session.access_token};
  },
  request:transport.request,status:transport.status,
  quiesce:async()=>{if(workspaceLock.current())throw Error('Cold restart required');await clearLocalReminders();},
  erase:file=>eraseAccountDatabase(file,name=>new File(defaultDatabaseDirectory,name).exists,name=>deleteDatabaseAsync(name),name=>new File(defaultDatabaseDirectory,name).delete()),
  async finishSession(owner){
   const current=await currentOwner();if(current===null)return;
   if(current.toLowerCase()!==owner)throw Error('Account changed');
   const {error}=await client.auth.signOut({scope:'local'});if(error)throw Error('Local session cleanup failed');
  },
 });
}
let controller:ReturnType<typeof build>|null=null;
export function nativeDeletion(){if(!controller)controller=build();return controller;}
