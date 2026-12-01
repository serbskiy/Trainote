// Bound network waits even if the platform fails to honour abort promptly.
export async function boundedFetch(input:RequestInfo|URL,init?:RequestInit,timeoutMs=12000):Promise<Response>{
 const controller=new AbortController();
 const source=init?.signal;
 if(source?.aborted)throw Error('Network aborted');
 let timer:ReturnType<typeof setTimeout>|undefined;
 let rejectCancellation:(error:Error)=>void=()=>{};
 const cancelled=new Promise<never>((_,reject)=>{rejectCancellation=reject;});
 const abort=()=>{rejectCancellation(Error('Network aborted'));controller.abort();};
 source?.addEventListener('abort',abort,{once:true});
 try{
  return await Promise.race([
   Promise.resolve().then(()=>{
    if(controller.signal.aborted)throw Error('Network aborted');
    return fetch(input,{...init,signal:controller.signal});
   }),
   cancelled,
   new Promise<never>((_,reject)=>{timer=setTimeout(()=>{reject(new Error('Network timeout'));controller.abort();},timeoutMs);}),
  ]);
 }finally{clearTimeout(timer);source?.removeEventListener('abort',abort);}
}
