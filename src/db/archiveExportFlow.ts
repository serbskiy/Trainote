import {normalizeBackupKey} from '../utils/backupEnvelope.ts';
type Draft<File>={recoveryKey:string;exportFile:(cancel:{readonly aborted:boolean},guard:()=>void)=>Promise<File>};
export async function shareArchiveOnce<File>(draft:Draft<File>,confirmation:string,keySaved:boolean,cancel:{readonly aborted:boolean},guard:()=>void,share:(file:File)=>Promise<boolean>,remove:(file:File)=>void){
 if(!keySaved||normalizeBackupKey(confirmation)!==draft.recoveryKey)throw Error('Confirm saved key');
 const check=()=>{guard();if(cancel.aborted)throw Error('Archive cancelled');};
 check();
 const file=await draft.exportFile(cancel,check);
 try{check();return await share(file);}
 finally{remove(file);}
}
