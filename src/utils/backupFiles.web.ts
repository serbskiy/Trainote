import {MAX_BACKUP_LENGTH} from './backup';
import {MAX_ENVELOPE_LENGTH} from './backupEnvelope';
export async function saveBackupFile(raw:string){
 const url=URL.createObjectURL(new Blob([raw],{type:'application/json'}));
 const link=document.createElement('a');link.href=url;
 link.download='trainote-backup-'+new Date().toISOString().slice(0,10)+'.json';
 document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);return true;
}
export function openBackupFile(receive:(raw:string)=>void,error:(message:string)=>void){
 const input=document.createElement('input');
 input.type='file';input.accept='.json,application/json';input.style.display='none';document.body.appendChild(input);
 const dispose=()=>input.remove();
 input.addEventListener('cancel',dispose,{once:true});
 input.addEventListener('change',()=>{
  const file=input.files?.[0];dispose();
  if(!file)return;
  if(file.size>MAX_BACKUP_LENGTH*4){error('Файл слишком большой');return;}
  void file.text().then(raw=>{if(raw.length>MAX_ENVELOPE_LENGTH)error('Файл слишком большой');else receive(raw);},()=>error('Не удалось прочитать файл'));
 },{once:true});
 input.click();
}
