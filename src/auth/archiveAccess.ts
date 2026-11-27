import {Share} from 'react-native';
import {nativeArchiveEnabled} from './archiveFeature';
import {authIssuer} from './client';
import {maintenanceIntentForFile} from './maintenanceScope';
import {createNativeMaintenanceRuntime} from './maintenanceRuntime';
import {workspaceLock} from '../db/workspace';
import {getDatabase} from '../db/database';
import {prepareNativeArchive} from '../db/nativeArchive';
import {shareArchiveOnce} from '../db/archiveExportFlow';
function enabled(){if(!nativeArchiveEnabled)throw Error('Native archive feature unavailable');}
export async function requestNativeMaintenance(){
 enabled();
 const intent=maintenanceIntentForFile(workspaceLock.required(),authIssuer);
 const runtime=createNativeMaintenanceRuntime(intent,()=>{});
 try{
  await runtime.verifyCurrent();
  // Ensure the normal schema and migrations exist before a later cold restore.
  await getDatabase();
  await runtime.controller.request(intent);
 }finally{runtime.dispose();}
}
export async function prepareArchiveExport(){
 enabled();
 const intent=maintenanceIntentForFile(workspaceLock.required(),authIssuer);
 const draft=await prepareNativeArchive();
 return {
  recoveryKey:draft.recoveryKey,
  async share(confirmation:string,keySaved:boolean,cancel:{readonly aborted:boolean}){
   enabled();
   const runtime=createNativeMaintenanceRuntime(intent,()=>{});
   try{
    await runtime.verifyCurrent();
    return await shareArchiveOnce(draft,confirmation,keySaved,cancel,runtime.assertCurrent,async file=>{
     await runtime.verifyCurrent();
     if(cancel.aborted)throw Error('Archive cancelled');
     const result=await Share.share({url:file.uri,title:'Архив Trainote'});
     return result.action===Share.sharedAction;
    },file=>{try{if(file.exists)file.delete();}catch{/* ciphertext cache cleanup fallback */}});
   }finally{runtime.dispose();}
  },
 };
}
