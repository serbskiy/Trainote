import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createCipheriv,createDecipheriv,randomBytes} from 'node:crypto';
import {parseEncryptedBackup,normalizeBackupKey,BACKUP_AAD,ENCRYPTED_BACKUP_FORMAT,MAX_ENVELOPE_LENGTH} from '../src/utils/backupEnvelope.ts';
test('encrypted envelope preserves legacy parsing and rejects unsupported or malformed formats',()=>{
 const base={format:ENCRYPTED_BACKUP_FORMAT,version:1,algorithm:'AES-256-GCM',combined:Buffer.alloc(29).toString('base64')};
 assert.deepEqual(parseEncryptedBackup(JSON.stringify(base)),base);
 assert.equal(parseEncryptedBackup(JSON.stringify({format:'trainote-backup',version:8})),null);
 for(const invalid of [{...base,version:2},{...base,algorithm:'AES-CBC'},{...base,key:'extra'},{...base,combined:'!'.repeat(40)},{...base,combined:Buffer.alloc(28).toString('base64')}]){
  assert.throws(()=>parseEncryptedBackup(JSON.stringify(invalid)));
 }
 assert.throws(()=>parseEncryptedBackup(' '.repeat(MAX_ENVELOPE_LENGTH+1)));
 assert.equal(normalizeBackupKey(' '+('AB'.repeat(32))+' '),'ab'.repeat(32));
 assert.throws(()=>normalizeBackupKey('password'));
});
test('v1 envelope interoperates with standard AES-GCM and authenticates data',()=>{
 const key=randomBytes(32),iv=randomBytes(12),raw=Buffer.from('Тренировка 🏋️');
 const cipher=createCipheriv('aes-256-gcm',key,iv);cipher.setAAD(Buffer.from(BACKUP_AAD));
 const payload=Buffer.concat([iv,cipher.update(raw),cipher.final(),cipher.getAuthTag()]);
 const envelope=parseEncryptedBackup(JSON.stringify({format:ENCRYPTED_BACKUP_FORMAT,version:1,algorithm:'AES-256-GCM',combined:payload.toString('base64')}));
 const open=(p,k)=>{const d=createDecipheriv('aes-256-gcm',k,p.subarray(0,12));d.setAAD(Buffer.from(BACKUP_AAD));d.setAuthTag(p.subarray(-16));return Buffer.concat([d.update(p.subarray(12,-16)),d.final()]);};
 assert.deepEqual(open(Buffer.from(envelope.combined,'base64'),key),raw);
 assert.throws(()=>open(payload,randomBytes(32)));
 const changed=Buffer.from(payload);changed[12]^=1;assert.throws(()=>open(changed,key));
});
