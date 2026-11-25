// Temporary diagnostic: reconstruct the npm-generated lock exactly, without write credentials.
const fs=require('node:fs');
const cp=require('node:child_process');
const before=JSON.parse(cp.execFileSync('git',['show','HEAD:package-lock.json'],{encoding:'utf8',maxBuffer:8*1024*1024}));
const after=JSON.parse(fs.readFileSync('package-lock.json','utf8'));
const changed=Object.fromEntries(Object.entries(after.packages).filter(([k,v])=>JSON.stringify(before.packages[k])!==JSON.stringify(v)));
const removed=Object.keys(before.packages).filter(k=>!(k in after.packages));
const meta=Object.fromEntries(Object.entries(after).filter(([k])=>k!=='packages'));
console.log('LOCK_DELTA_BEGIN');
for(const [key,value] of Object.entries(changed))console.log('LOCK_ENTRY '+JSON.stringify([key,value]));
console.log('LOCK_REMOVED '+JSON.stringify(removed));
console.log('LOCK_META '+JSON.stringify(meta));
console.log('LOCK_DELTA_END');
