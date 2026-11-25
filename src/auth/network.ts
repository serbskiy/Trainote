// Bound network waits even if the platform fails to honour abort promptly.
export async function boundedFetch(input:RequestInfo|URL,init?:RequestInit,timeoutMs=12000):Promise<Response>{
 const controller=new AbortController();
 const source=init?.signal;
 const abort=()=>controller.abort();
 if(source?.aborted)abort();else source?.addEventListener('abort',abort,{once:true});
 let timer:ReturnType<typeof setTimeout>|undefined;
 try{
  return await Promise.race([
   fetch(input,{...init,signal:controller.signal}),
   new Promise<never>((_,reject)=>{timer=setTimeout(()=>{reject(new Error('Network timeout'));controller.abort();},timeoutMs);}),
  ]);
 }finally{clearTimeout(timer);source?.removeEventListener('abort',abort);}
}
