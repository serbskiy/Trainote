// Bounded file transport for the encrypted archive candidate. No plaintext on disk.
import {MAX_ARCHIVE_BYTES,MAX_ARCHIVE_LINE} from './archiveFraming.ts';
import {archiveLines} from './archiveLines.ts';
// Base64, frame overhead and at most one frame per row plus the final frame.
export const MAX_ARCHIVE_FILE_BYTES=512*1024*1024;
export const ARCHIVE_READ_SIZE=64*1024;
export type ArchiveReadHandle={size:number|null;offset:number|null;readBytes:(length:number)=>Promise<Uint8Array>|Uint8Array;close:()=>void};
export type ArchiveWriteHandle={offset:number|null;writeBytes:(bytes:Uint8Array)=>Promise<void>|void;close:()=>void};
export type ArchiveCancel={readonly aborted:boolean};
export function checkArchiveCancel(cancel?:ArchiveCancel){if(cancel?.aborted)throw Error('Archive operation cancelled');}
export async function* archiveFileChunks(open:()=>ArchiveReadHandle,cancel?:ArchiveCancel):AsyncGenerator<Uint8Array>{
 checkArchiveCancel(cancel);
 const handle=open();
 try{
  const size=handle.size;
  if(size===null||!Number.isSafeInteger(size)||size<=0||size>MAX_ARCHIVE_FILE_BYTES||handle.offset!==0)throw Error('Invalid archive file size');
  let read=0;
  while(read<size){
   checkArchiveCancel(cancel);
   const requested=Math.min(ARCHIVE_READ_SIZE,size-read);
   const bytes=await handle.readBytes(requested);
   if(!bytes.length||bytes.length>requested)throw Error('Archive file changed or truncated');
   read+=bytes.length;
   if(handle.offset!==read||handle.size!==size)throw Error('Archive file changed while reading');
   checkArchiveCancel(cancel);yield bytes;
  }
  checkArchiveCancel(cancel);
  if(handle.size!==size)throw Error('Archive file changed while reading');
 }finally{handle.close();}
}
export function readArchiveFile(open:()=>ArchiveReadHandle,cancel?:ArchiveCancel){return archiveLines(archiveFileChunks(open,cancel));}
export async function withArchiveFileWriter<T>(open:()=>ArchiveWriteHandle,work:(write:(line:string)=>Promise<void>)=>Promise<T>,cancel?:ArchiveCancel):Promise<T>{
 checkArchiveCancel(cancel);
 const handle=open();
 let size=0,active=true,writing=false;
 try{
  if(handle.offset!==0)throw Error('Archive file must start at offset zero');
  const result=await work(async line=>{
   if(!active||writing)throw Error('Archive writer is not available');
   writing=true;
   try{
    checkArchiveCancel(cancel);
    if(!line.length||line.length>MAX_ARCHIVE_LINE||/[^\x20-\x7e]/.test(line))throw Error('Invalid archive output line');
    const bytes=new TextEncoder().encode(line+'\n');
    if(size+bytes.length>MAX_ARCHIVE_FILE_BYTES||size>MAX_ARCHIVE_BYTES*2)throw Error('Archive file too large');
    await handle.writeBytes(bytes);size+=bytes.length;
    if(handle.offset!==size)throw Error('Incomplete archive write');
    checkArchiveCancel(cancel);
   }finally{writing=false;}
  });
  if(writing)throw Error('Archive write not awaited');
  checkArchiveCancel(cancel);
  return result;
 }finally{active=false;handle.close();}
}
