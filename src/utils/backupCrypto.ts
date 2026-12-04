import {AESEncryptionKey,AESKeySize,AESSealedData,aesEncryptAsync,aesDecryptAsync} from 'expo-crypto';
import {BACKUP_AAD,ENCRYPTED_BACKUP_FORMAT,MAX_ENCRYPTED_BYTES,normalizeBackupKey,parseEncryptedBackup,type EncryptedBackup} from './backupEnvelope';
const aad=()=>new TextEncoder().encode(BACKUP_AAD);
export async function newBackupKey(){
 const key=await AESEncryptionKey.generate(AESKeySize.AES256);
 return normalizeBackupKey(await key.encoded('hex'));
}
export async function encryptBackup(raw:string,recoveryKey:string){
 const bytes=new TextEncoder().encode(raw);
 if(!bytes.length||bytes.length>MAX_ENCRYPTED_BYTES)throw Error('Защищённая копия ограничена 20 МБ исходных данных');
 try{
  const key=await AESEncryptionKey.import(normalizeBackupKey(recoveryKey),'hex');
  const sealed=await aesEncryptAsync(bytes,key,{nonce:{length:12},additionalData:aad()});
  const combined=await sealed.combined('base64');
  if(typeof combined!=='string')throw Error('Не удалось закодировать копию');
  const result:EncryptedBackup={format:ENCRYPTED_BACKUP_FORMAT,version:1,algorithm:'AES-256-GCM',combined};
  const output=JSON.stringify(result);
  if(!parseEncryptedBackup(output))throw Error('Не удалось создать защищённую копию');
  return output;
 }finally{bytes.fill(0);}
}
export async function decryptBackup(envelope:EncryptedBackup,recoveryKey:string){
 const hex=normalizeBackupKey(recoveryKey);
 try{
  const key=await AESEncryptionKey.import(hex,'hex');
  const sealed=AESSealedData.fromCombined(envelope.combined,{ivLength:12,tagLength:16});
  const bytes=await aesDecryptAsync(sealed,key,{additionalData:aad(),output:'bytes'});
  if(typeof bytes==='string')throw Error('Неверный формат данных');
  try{if(bytes.length>MAX_ENCRYPTED_BYTES)throw Error('Размер превышен');return new TextDecoder().decode(bytes);}finally{bytes.fill(0);}
 }catch{throw Error('Неверный ключ или повреждённая защищённая копия');}
}
