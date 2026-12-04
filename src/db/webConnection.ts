import type { SQLiteDatabase } from 'expo-sqlite';
import {createSerialQueue} from '../utils/serialQueue.ts';

// Serialize the whole transaction, not just individual SQL statements. Native
// exclusive transactions open a separate connection; ordinary queries must
// wait for their commit/rollback too. Web has one connection and no native
// exclusive API. Always give callbacks the unqueued transaction handle.
export function serializedConnection(raw: SQLiteDatabase, native: boolean): SQLiteDatabase {
  const enqueue=createSerialQueue();
  return new Proxy(raw, {
    get(target,key) {
      if(key==='withExclusiveTransactionAsync'){
        return (task:(tx:SQLiteDatabase)=>Promise<void>)=>enqueue(()=>native
          ? raw.withExclusiveTransactionAsync(task)
          : raw.withTransactionAsync(()=>task(raw)));
      }
      const value:unknown=Reflect.get(target,key,target);
      if(typeof value!=='function')return value;
      if(typeof key==='string'&&key.endsWith('Async')){
        return (...args:unknown[])=>enqueue(async()=>await Reflect.apply(value,target,args));
      }
      return value.bind(target);
    },
  });
}
export const webConnection=(raw:SQLiteDatabase)=>serializedConnection(raw,false);
