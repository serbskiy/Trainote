// Bounded ASCII line reader for the encrypted JSON-lines transport.
// The writer emits ASCII metadata/base64 only; reject other bytes and oversized lines.
import {MAX_ARCHIVE_LINE} from './archiveFraming.ts';
export async function* archiveLines(chunks:AsyncIterable<Uint8Array>):AsyncGenerator<string>{
 const buffer=new Uint8Array(MAX_ARCHIVE_LINE);
 let used=0;
 const decoder=new TextDecoder();
 for await(const chunk of chunks){
  for(const byte of chunk){
   if(byte===10){
    if(!used)throw Error('Empty archive line');
    yield decoder.decode(buffer.subarray(0,used));used=0;continue;
   }
   if(byte<32||byte>126||used===buffer.length)throw Error('Invalid archive line');
   buffer[used++]=byte;
  }
 }
 if(used)throw Error('Incomplete archive line');
}
