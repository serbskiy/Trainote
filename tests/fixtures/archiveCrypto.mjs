import {createCipheriv,createDecipheriv,randomBytes} from 'node:crypto';
export function archiveCrypto(key=randomBytes(32)){
 return {
  seal:async(plain,aad)=>{
   const nonce=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,nonce);cipher.setAAD(aad);
   return Buffer.concat([nonce,cipher.update(plain),cipher.final(),cipher.getAuthTag()]).toString('base64');
  },
  open:async(combined,aad)=>{
   const data=Buffer.from(combined,'base64'),cipher=createDecipheriv('aes-256-gcm',key,data.subarray(0,12));cipher.setAAD(aad);cipher.setAuthTag(data.subarray(-16));
   return Buffer.concat([cipher.update(data.subarray(12,-16)),cipher.final()]);
  },
 };
}
