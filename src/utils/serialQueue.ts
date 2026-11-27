// Preserve the order of directory reads and writes. A failed operation never poisons the queue.
export function createSerialQueue(){
 let tail:Promise<unknown>=Promise.resolve();
 return function enqueue<T>(work:()=>Promise<T>):Promise<T>{
  const next=tail.then(work,work);tail=next.catch(()=>{});return next;
 };
}
