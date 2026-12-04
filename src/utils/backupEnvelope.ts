// Versioned envelope; never contains the recovery key or plaintext records.
export const ENCRYPTED_BACKUP_FORMAT='trainote-encrypted-backup';
export const MAX_ENCRYPTED_BYTES=20_000_000;
export const MAX_ENVELOPE_LENGTH=Math.ceil((MAX_ENCRYPTED_BYTES+28)/3)*4+256;
export const BACKUP_AAD='trainote-encrypted-backup:v1:aes-256-gcm';
export type EncryptedBackup={format:typeof ENCRYPTED_BACKUP_FORMAT;version:1;algorithm:'AES-256-GCM';combined:string};
export function normalizeBackupKey(value:string){
 const key=value.trim().toLowerCase();
 if(!/^[0-9a-f]{64}$/.test(key))throw Error('Нужен ключ из 64 шестнадцатеричных символов');
 return key;
}
export function parseEncryptedBackup(raw:string):EncryptedBackup|null{
 if(raw.length>MAX_ENVELOPE_LENGTH)throw Error('Файл копии слишком большой');
 let value:unknown;
 try{value=JSON.parse(raw);}catch{return null;}
 if(!value||typeof value!=='object'||Array.isArray(value))return null;
 const x=value as Record<string,unknown>;
 if(x.format!==ENCRYPTED_BACKUP_FORMAT)return null;
 if(Object.keys(x).length!==4||x.version!==1||x.algorithm!=='AES-256-GCM'||typeof x.combined!=='string')throw Error('Неизвестный формат защищённой копии');
 const b=x.combined;
 if(b.length<40||b.length%4!==0||b.length>Math.ceil((MAX_ENCRYPTED_BYTES+28)/3)*4||!/^[A-Za-z0-9+/]+={0,2}$/.test(b))throw Error('Повреждённая защищённая копия');
 const bytes=b.length/4*3-(b.endsWith('==')?2:b.endsWith('=')?1:0);
 if(bytes<29||bytes>MAX_ENCRYPTED_BYTES+28)throw Error('Недопустимый размер защищённой копии');
 return {format:ENCRYPTED_BACKUP_FORMAT,version:1,algorithm:'AES-256-GCM',combined:b};
}
