// UI-independent restore workflow. No key or file path is persisted here.
export type RestoreMode='empty'|'replace';
export type RestorePreview={frames:number;bytes:number;counts:number[]};
type Session={preview:()=>Promise<RestorePreview>;restore:(mode:RestoreMode)=>Promise<unknown>};
type Cancel={aborted:boolean};
export function createRestoreFlow<File>(prepare:(file:File,key:string,cancel:Cancel)=>Promise<Session>,reverify:()=>Promise<void>,finish:()=>Promise<void>){
 let active=false,closed=false,committed=false;
 let session:Session|null=null,cancel:Cancel|null=null;
 async function exclusive<T>(work:()=>Promise<T>){
  if(active||closed)throw Error('Restore operation unavailable');
  active=true;try{return await work();}finally{active=false;}
 }
 return {
  get busy(){return active;},
  get committed(){return committed;},
  cancel(){if(cancel)cancel.aborted=true;session=null;},
  preview(file:File,key:string){return exclusive(async()=>{
   if(committed)throw Error('Restore already committed');
   session=null;const token={aborted:false};cancel=token;
   await reverify();
   const prepared=await prepare(file,key,token);
   const summary=await prepared.preview();
   if(token.aborted)throw Error('Restore cancelled');
   session=prepared;
   return {...summary,counts:[...summary.counts]};
  });},
  restore(mode:RestoreMode,confirmed:boolean){return exclusive(async()=>{
   if(!confirmed||!session||!cancel||cancel.aborted||committed)throw Error('Confirm a verified archive first');
   const prepared=session;session=null;
   await reverify();
   if(cancel.aborted)throw Error('Restore cancelled');
   await prepared.restore(mode);
   // Cancellation after COMMIT cannot undo a successful restore.
   committed=true;
  });},
  exit(){return exclusive(async()=>{session=null;if(cancel)cancel.aborted=true;await finish();closed=true;});},
 };
}
