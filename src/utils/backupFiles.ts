import {Share,Platform} from 'react-native';
import {File,Paths} from 'expo-file-system';
import * as Legacy from 'expo-file-system/legacy';
import {MAX_BACKUP_LENGTH} from './backup';
import {MAX_ENVELOPE_LENGTH} from './backupEnvelope';
export async function saveBackupFile(raw:string){
 const name='trainote-backup-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json';
 if(Platform.OS==='android'){
  const permission=await Legacy.StorageAccessFramework.requestDirectoryPermissionsAsync();
  if(!permission.granted)return false;
  const uri=await Legacy.StorageAccessFramework.createFileAsync(permission.directoryUri,name,'application/json');
  await Legacy.writeAsStringAsync(uri,raw);return true;
 }
 const file=new File(Paths.cache,name);
 try{
  file.create();await file.write(raw);
  const result=await Share.share({url:file.uri,title:'Резервная копия Trainote'});
  return result.action===Share.sharedAction;
 }finally{
  // The exported copy belongs to the selected destination, not the app cache.
  try{if(file.exists)file.delete();}catch{/* OS cache cleanup remains a fallback. */}
 }
}
export async function openBackupFile(receive:(raw:string)=>void,error:(message:string)=>void){
 try{
  const picked=await File.pickFileAsync({multipleFiles:false});
  if(picked.canceled)return;
  const file=picked.result;
  if(file.size>MAX_BACKUP_LENGTH*4){error('Файл слишком большой');return;}
  const raw=await file.text();
  if(raw.length>MAX_ENVELOPE_LENGTH){error('Файл слишком большой');return;}
  receive(raw);
 }catch(e){error(e instanceof Error?e.message:'Не удалось открыть файл');}
}
