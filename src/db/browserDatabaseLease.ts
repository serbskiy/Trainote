// Expo SQLite's browser storage is shared by tabs of one origin.
// Keep a single live owner; never clear or replace the existing database.
type Release=()=>void;
type Locks={request:(name:string,options:{ifAvailable:true},callback:(lock:unknown)=>Promise<void>|void)=>Promise<unknown>};
export async function acquireBrowserDatabaseLease():Promise<Release>{
 const locks=(globalThis as unknown as {navigator?:{locks?:Locks}}).navigator?.locks;
 if(!locks)return ()=>{};
 return new Promise<Release>((resolve,reject)=>{
  void locks.request('trainote-sqlite-workspace',{ifAvailable:true},lock=>{
   if(!lock){reject(Error('Закройте другие вкладки Trainote и повторите загрузку.'));return;}
   return new Promise<void>(release=>resolve(release));
  }).catch(reject);
 });
}
