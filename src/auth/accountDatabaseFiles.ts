// Only invoked after trusted server confirmation and cold scope reservation.
// Delete exactly one account database and its SQLite sidecars; never a directory.
export function accountDatabaseFiles(file:string){
 if(!/^trainote-account-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.db$/.test(file))throw Error('Invalid deletion file');
 return [file,file+'-wal',file+'-shm',file+'-journal'];
}
export async function eraseAccountDatabase(file:string,exists:(name:string)=>boolean,removeMain:(name:string)=>Promise<void>,removeSidecar:(name:string)=>void){
 const names=accountDatabaseFiles(file);
 if(exists(file))await removeMain(file);
 for(const name of names.slice(1))if(exists(name))removeSidecar(name);
 if(names.some(exists))throw Error('Database cleanup incomplete');
}
