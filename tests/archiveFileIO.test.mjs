import {test} from 'node:test';
import assert from 'node:assert/strict';
import {archiveFileChunks,readArchiveFile,withArchiveFileWriter,MAX_ARCHIVE_FILE_BYTES,ARCHIVE_READ_SIZE} from '../src/utils/archiveFileIO.ts';
import {writeArchive,readArchive} from '../src/utils/archiveFraming.ts';
import {archiveCrypto} from './fixtures/archiveCrypto.mjs';
async function collect(iter){const out=[];for await(const value of iter)out.push(value);return out;}
function source(text,max=Infinity){
 const bytes=new TextEncoder().encode(text);
 let closed=0,offset=0;
 const handle={size:bytes.length,get offset(){return offset;},async readBytes(n){assert.ok(n<=ARCHIVE_READ_SIZE);const part=bytes.slice(offset,offset+Math.min(n,max));offset+=part.length;return part;},close(){closed++;}};
 return {handle,closed:()=>closed};
}
test('file reader tolerates partial reads and closes at EOF or early consumer exit',async()=>{
 const a=source('hello\nworld\n',2);
 assert.deepEqual(await collect(readArchiveFile(()=>a.handle)),['hello','world']);
 assert.equal(a.closed(),1);
 const b=source('hello\nworld\n',2);
 for await(const line of readArchiveFile(()=>b.handle)){assert.equal(line,'hello');break;}
 assert.equal(b.closed(),1);
});
test('file reader rejects invalid size, truncation, offset mismatch and cancellation',async()=>{
 for(const size of [null,0,-1,MAX_ARCHIVE_FILE_BYTES+1]){
  let closed=false;
  await assert.rejects(()=>collect(archiveFileChunks(()=>({size,offset:0,readBytes:async()=>{throw Error('unexpected read');},close(){closed=true;}}))),/size/);
  assert.equal(closed,true);
 }
 let closed=0;
 await assert.rejects(()=>collect(archiveFileChunks(()=>({size:10,offset:0,readBytes:async()=>new Uint8Array(),close(){closed++;}}))),/truncated/);
 await assert.rejects(()=>collect(archiveFileChunks(()=>({size:10,offset:0,readBytes:async()=>new Uint8Array([1]),close(){closed++;}}))),/changed/);
 assert.equal(closed,2);
 const a=source('hello\nworld\n',2),cancel={aborted:false};
 await assert.rejects(async()=>{for await(const chunk of archiveFileChunks(()=>a.handle,cancel)){assert.ok(chunk.length);cancel.aborted=true;}},/cancelled/);
 assert.equal(a.closed(),1);
});
test('file writer emits ordered lines, checks offset and closes on write failure',async()=>{
 let offset=0,closed=0,output='';
 const h={get offset(){return offset;},async writeBytes(bytes){output+=new TextDecoder().decode(bytes);offset+=bytes.length;},close(){closed++;}};
 assert.equal(await withArchiveFileWriter(()=>h,async write=>{await write('a');await write('b');return 42;}),42);
 assert.equal(output,'a\nb\n');assert.equal(closed,1);
 await assert.rejects(()=>withArchiveFileWriter(()=>({offset:0,writeBytes:async()=>{},close(){closed++;}}),write=>write('x')),/Incomplete/);
 await assert.rejects(()=>withArchiveFileWriter(()=>({offset:0,writeBytes:async()=>{throw Error('disk full');},close(){closed++;}}),write=>write('x')),/disk full/);
 assert.equal(closed,3);
});
test('file writer cancels without reporting success and rejects non-ASCII lines',async()=>{
 let offset=0,closed=0;
 const cancel={aborted:false};
 const h={get offset(){return offset;},async writeBytes(bytes){offset+=bytes.length;cancel.aborted=true;},close(){closed++;}};
 await assert.rejects(()=>withArchiveFileWriter(()=>h,write=>write('valid'),cancel),/cancelled/);
 await assert.rejects(()=>withArchiveFileWriter(()=>({offset:0,writeBytes:async()=>{throw Error('unexpected write');},close(){closed++;}}),write=>write('é')),/Invalid/);
 assert.equal(closed,2);
});
test('file transport writes and reads authenticated archive through short reads',async()=>{
 const crypto=archiveCrypto();let offset=0,output='';
 async function* empty(){}
 const result=await withArchiveFileWriter(()=>({get offset(){return offset;},async writeBytes(bytes){output+=new TextDecoder().decode(bytes);offset+=bytes.length;},close(){}}),write=>writeArchive('a'.repeat(32),empty(),crypto,write));
 const a=source(output,7);
 assert.deepEqual(await readArchive(readArchiveFile(()=>a.handle),crypto,async()=>{throw Error('unexpected rows');}),result);
 assert.equal(a.closed(),1);
});
