// Candidate encrypted archive framing. Not a live restore format yet.
// Every archive must receive a fresh random 256-bit key; use standard AES-GCM adapters.
import {TABLE_ORDER,BACKUP_TABLES,type BackupTable,type BackupRow} from './backup.ts';
export const ARCHIVE_FORMAT='trainote-archive-v1';
export const MAX_FRAME_BYTES=512*1024;
export const MAX_FRAME_ROWS=256;
export const MAX_ARCHIVE_ROWS=1_000_000;
export const MAX_ARCHIVE_BYTES=256*1024*1024;
export const MAX_ARCHIVE_LINE=Math.ceil((MAX_FRAME_BYTES+28)/3)*4+256;
const MAX_FRAMES=MAX_ARCHIVE_ROWS+1;
const encoder=new TextEncoder();
type FrameKind='rows'|'end';
export type ArchiveCrypto={
 seal:(plain:Uint8Array,aad:Uint8Array)=>Promise<string>;
 open:(combined:string,aad:Uint8Array)=>Promise<Uint8Array>;
};
export type ArchiveBatch={table:BackupTable;rows:BackupRow[]};
function fail():never{throw Error('Invalid or incomplete Trainote archive');}
function object(x:unknown):x is Record<string,unknown>{return !!x&&typeof x==='object'&&!Array.isArray(x);}
function exact(x:Record<string,unknown>,keys:string[]){return Object.keys(x).length===keys.length&&keys.every(k=>Object.prototype.hasOwnProperty.call(x,k));}
function json(line:string):unknown{try{return JSON.parse(line);}catch{return fail();}}
function checkId(id:string){if(!/^[0-9a-f]{32}$/.test(id))fail();}
function aad(id:string,index:number,kind:FrameKind){return encoder.encode(JSON.stringify([ARCHIVE_FORMAT,id,index,kind]));}
function checkCombined(value:unknown):asserts value is string{
 if(typeof value!=='string'||value.length<40||value.length>MAX_ARCHIVE_LINE||value.length%4!==0||!/^[A-Za-z0-9+/]+={0,2}$/.test(value))fail();
 const bytes=value.length/4*3-(value.endsWith('==')?2:value.endsWith('=')?1:0);
 if(bytes<29||bytes>MAX_FRAME_BYTES+28)fail();
}
const specs=Object.fromEntries(TABLE_ORDER.map(t=>[t,BACKUP_TABLES[t].split(' ').map(x=>x.split(':'))]));
function validateBatch(input:unknown):ArchiveBatch{
 if(!object(input)||!exact(input,['table','rows'])||typeof input.table!=='string'||!TABLE_ORDER.includes(input.table as BackupTable)||!Array.isArray(input.rows)||!input.rows.length||input.rows.length>MAX_FRAME_ROWS)fail();
 const table=input.table as BackupTable;
 const spec=specs[table];
 for(const row of input.rows){
  if(!object(row)||Object.keys(row).length!==spec.length)fail();
  for(const [key,kind] of spec){
   if(!Object.prototype.hasOwnProperty.call(row,key))fail();
   const value=row[key];
   if(value===null&&kind.endsWith('?'))continue;
   if(kind.startsWith('s')&&typeof value==='string')continue;
   if(kind.startsWith('n')&&typeof value==='number'&&Number.isFinite(value))continue;
   fail();
  }
 }
 return {table,rows:input.rows as BackupRow[]};
}
function tracker(){
 let previous=-1,total=0;
 const counts=TABLE_ORDER.map(()=>0);
 return {counts,add(batch:ArchiveBatch){
  const index=TABLE_ORDER.indexOf(batch.table);
  if(index<previous)fail();previous=index;
  counts[index]+=batch.rows.length;total+=batch.rows.length;
  if(total>MAX_ARCHIVE_ROWS)fail();
 }};
}
export async function writeArchive(id:string,batches:AsyncIterable<ArchiveBatch>,crypto:ArchiveCrypto,write:(line:string)=>Promise<void>){
 checkId(id);
 let index=0,bytes=0;
 const state=tracker();
 async function emit(kind:FrameKind,value:unknown){
  if(index>=MAX_FRAMES)fail();
  const plain=encoder.encode(JSON.stringify(value));
  try{
   bytes+=plain.length;if(!plain.length||plain.length>MAX_FRAME_BYTES||bytes>MAX_ARCHIVE_BYTES)fail();
   const combined=await crypto.seal(plain,aad(id,index,kind));checkCombined(combined);
   await write(JSON.stringify({kind,combined}));index++;
  }finally{plain.fill(0);}
 }
 await write(JSON.stringify({format:ARCHIVE_FORMAT,id}));
 for await(const batch of batches){const validated=validateBatch(batch);state.add(validated);await emit('rows',validated);}
 await emit('end',{counts:state.counts});
 return {frames:index,bytes,counts:[...state.counts]};
}
// Sink must stage only. A real restore must validate business invariants and atomically
// publish only AFTER this function succeeds, with rollback on any failure.
export async function readArchive(lines:AsyncIterable<string>,crypto:ArchiveCrypto,stage:(batch:ArchiveBatch)=>Promise<void>){
 let id:string|null=null,index=0,bytes=0,finished=false;
 const state=tracker();
 for await(const line of lines){
  if(finished||line.length>MAX_ARCHIVE_LINE)fail();
  const frame=json(line);
  if(!object(frame))fail();
  if(id===null){
   if(!exact(frame,['format','id'])||frame.format!==ARCHIVE_FORMAT||typeof frame.id!=='string')fail();
   checkId(frame.id);id=frame.id;continue;
  }
  if(index>=MAX_FRAMES||!exact(frame,['kind','combined'])||(frame.kind!=='rows'&&frame.kind!=='end'))fail();
  checkCombined(frame.combined);
  const plain=await crypto.open(frame.combined,aad(id,index,frame.kind));
  try{
   bytes+=plain.length;if(!plain.length||plain.length>MAX_FRAME_BYTES||bytes>MAX_ARCHIVE_BYTES)fail();
   const payload=json(new TextDecoder('utf-8',{fatal:true}).decode(plain));
   if(frame.kind==='rows'){
    const batch=validateBatch(payload);state.add(batch);await stage(batch);
   }else{
    if(!object(payload)||!exact(payload,['counts'])||!Array.isArray(payload.counts)||payload.counts.length!==state.counts.length||state.counts.some((n,i)=>n!==(payload.counts as unknown[])[i]))fail();
    finished=true;
   }
   index++;
  }finally{plain.fill(0);}
 }
 if(id===null||!finished)fail();
 return {frames:index,bytes,counts:[...state.counts]};
}
