import type { SQLiteDatabase } from 'expo-sqlite';

// One owner per browser tab. Queue every database operation exposed to the app;
// the transaction callback gets the raw connection, not this queued proxy.
export function webConnection(raw: SQLiteDatabase): SQLiteDatabase {
  let tail: Promise<unknown> = Promise.resolve();
  function enqueue<T>(task: () => Promise<T>): Promise<T> {
    const result = tail.then(task);
    tail = result.catch(() => undefined);
    return result;
  }
  return new Proxy(raw, {
    get(target, key) {
      if (key === 'withExclusiveTransactionAsync') {
        return (task: (tx: SQLiteDatabase) => Promise<void>) =>
          enqueue(() => raw.withTransactionAsync(() => task(raw)));
      }
      const value: unknown = Reflect.get(target, key, target);
      if (typeof value !== 'function') return value;
      if (typeof key === 'string' && key.endsWith('Async')) {
        return (...args: unknown[]) => enqueue(async () => await Reflect.apply(value, target, args));
      }
      return value.bind(target);
    },
  });
}
