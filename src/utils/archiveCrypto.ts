import {AESEncryptionKey,AESKeySize,AESSealedData,aesEncryptAsync,aesDecryptAsync,getRandomBytesAsync} from 'expo-crypto';
import {normalizeBackupKey} from './backupEnvelope';
import {MAX_FRAME_BYTES,type ArchiveCrypto} from './archiveFraming';
export async function newArchiveCredentials(){
 const key=await AESEncryptionKey.generate(AESKeySize.AES256);
 const id=Array.from(await getRandomBytesAsync(16),b=>b.toString(16).padStart(2,'0')).join('');
 return {id,recoveryKey:normalizeBackupKey(await key.encoded('hex'))};
}
// The caller generates a fresh key for each export and saves it separately.
// Do not reuse a key across archives or expose it in the archive metadata.
export async function nativeArchiveCrypto(recoveryKey:string):Promise<ArchiveCrypto>{
 const key=await AESEncryptionKey.import(normalizeBackupKey(recoveryKey),'hex');
 return {
  async seal(plain,aad){
   if(!plain.length||plain.length>MAX_FRAME_BYTES)throw Error('Invalid archive frame');
   // Make owned ArrayBuffer views for native SDK argument compatibility.
   const sealed=await aesEncryptAsync(new Uint8Array(plain),key,{nonce:{length:12},additionalData:new Uint8Array(aad)});
   const combined=await sealed.combined('base64');
   if(typeof combined!=='string')throw Error('Invalid sealed frame');
   return combined;
  },
  async open(combined,aad){
   const sealed=AESSealedData.fromCombined(combined,{ivLength:12,tagLength:16});
   const bytes=await aesDecryptAsync(sealed,key,{additionalData:new Uint8Array(aad),output:'bytes'});
   if(typeof bytes==='string')throw Error('Invalid archive frame');
   if(!bytes.length||bytes.length>MAX_FRAME_BYTES){bytes.fill(0);throw Error('Invalid archive frame size');}
   return bytes;
  },
 };
}
