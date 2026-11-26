// Temporary targeted compatibility patch for expo-sqlite 58.0.18 web only.
// Keep the existing OPFS paths unchanged. SQLite needs room for its journal suffix.
// Upstream AccessHandlePoolVFS metadata allows 512-byte paths; 256 stays below it.
// Re-evaluate this patch when changing SDK versions. No OPFS files are modified.
const fs=require('node:fs');
const path=require('node:path');
const root=path.dirname(require.resolve('expo-sqlite/package.json'));
const version=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8')).version;
if(version!=='58.0.18')throw Error('Review Trainote web SQLite compatibility patch for expo-sqlite '+version);
const vfs=path.join(root,'web','wa-sqlite','VFS.js');
const target=path.join(root,'web','wa-sqlite','AccessHandlePoolVFS.js');
if(!fs.readFileSync(vfs,'utf8').includes('mxPathname = 64;'))throw Error('Unexpected upstream VFS pathname definition');
const marker='export class AccessHandlePoolVFS extends FacadeVFS {';
const patch=marker+'\n  mxPathname = 256; // Trainote: UUID workspace paths and journal suffixes';
const old=fs.readFileSync(target,'utf8');
if(old.includes(patch)){console.log('Trainote web SQLite pathname patch already applied');}
else{
 if(old.split(marker).length!==2||!old.includes('HEADER_MAX_PATH_SIZE = 512;'))throw Error('Unexpected upstream AccessHandlePoolVFS definition');
 fs.writeFileSync(target,old.replace(marker,patch),'utf8');
 console.log('Trainote web SQLite pathname patch applied');
}
