// Shared queue for journal draft IO and legacy backup replacement.
// Successful replacement invalidates mounted editor generations; failed replacement does not.
import {createSerialQueue} from '../utils/serialQueue.ts';
export function createDraftWriteGate(){
 const enqueue=createSerialQueue();
 let generation=0;
 return {
  generation:()=>generation,
  run<T>(work:()=>Promise<T>,expected?:number){
   return enqueue(async()=>{
    if(expected!==undefined&&expected!==generation)throw Error('Рабочие данные восстановлены. Закройте редактор и откройте тренировку заново.');
    return work();
   });
  },
  replace<T>(work:()=>Promise<T>){
   return enqueue(async()=>{const result=await work();generation++;return result;});
  },
 };
}
export const draftWriteGate=createDraftWriteGate();
