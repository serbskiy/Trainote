// Shared engine: runs only inside a transaction. Testable with a real SQLite database.
type Params=(string|number|null)[];
export type BlockConnection={all:<T>(sql:string,params?:Params)=>Promise<T[]>;run:(sql:string,params?:Params)=>Promise<unknown>};
const end="datetime(e.date || ' ' || e.time, '+' || e.duration || ' minutes')";
const start="datetime(e.date || ' ' || e.time)";
const eligible="e.kind IN ('personal','split','group','online') AND COALESCE(r.counted, CASE WHEN e.kind IN ('personal','split') THEN 1 ELSE 0 END)=1";
const window="e.date>=b.start_date AND (b.end_date IS NULL OR e.date<=b.end_date) AND "+start+">=b.created_local";
export async function reconcileBlocks(db:BlockConnection,now:string,autoComplete=true){
 // Only scheduled events can be auto-completed; manual cancelled/no_show are never changed.
 if(autoComplete)await db.run("UPDATE schedule_events AS e SET status='completed',updated_at=? WHERE status='scheduled' AND e.date<=substr(?,1,10) AND duration>0 AND "+end+"<=?",[now,now,now]);
 // Explicit cleanup also works on SQLite connections with foreign_keys disabled.
 await db.run("DELETE FROM schedule_block_rules WHERE NOT EXISTS (SELECT 1 FROM schedule_events e WHERE e.id=schedule_block_rules.event_id)");
 await db.run("DELETE FROM block_debits AS d WHERE NOT EXISTS (SELECT 1 FROM schedule_events e JOIN schedule_participants p ON p.event_id=e.id AND p.client_id=d.client_id JOIN training_blocks b ON b.id=d.block_id AND b.client_id=p.client_id LEFT JOIN schedule_block_rules r ON r.event_id=e.id WHERE e.id=d.event_id AND e.status='completed' AND "+eligible+" AND "+window+" AND e.date<=substr(?,1,10))",[now]);
 // Every event uses the same block priority: earliest expiry, then creation order.
 // Fill higher-priority blocks with their earliest eligible unassigned events first.
 // Keep existing valid debits untouched, and bound database calls by blocks, not events.
 const today=now.slice(0,10);
 const available=await db.all<{id:string;client_id:string;start_date:string;end_date:string|null;created_local:string;remaining:number}>(`
  SELECT b.id,b.client_id,b.start_date,b.end_date,b.created_local,
   b.total-b.initial_used-COUNT(d.block_id) AS remaining
  FROM training_blocks b JOIN clients c ON c.id=b.client_id
  LEFT JOIN block_debits d ON d.block_id=b.id
  WHERE b.closed=0 AND b.start_date<=?
  GROUP BY b.id HAVING remaining>0
  ORDER BY b.client_id,b.end_date IS NULL,b.end_date,b.start_date,b.created_local,b.id`,[today]);
 for(const block of available){
  const lastDate=block.end_date&&block.end_date<today?block.end_date:today;
  await db.run(`INSERT INTO block_debits(event_id,client_id,block_id)
   SELECT e.id,p.client_id,? FROM schedule_participants p
   JOIN schedule_events e ON e.id=p.event_id
   LEFT JOIN schedule_block_rules r ON r.event_id=e.id
   WHERE p.client_id=? AND e.status='completed' AND ${eligible}
    AND e.date BETWEEN ? AND ? AND ${start}>=?
    AND NOT EXISTS (SELECT 1 FROM block_debits d WHERE d.event_id=e.id AND d.client_id=p.client_id)
   ORDER BY e.date,e.time,e.id LIMIT ?`,
   [block.id,block.client_id,block.start_date,lastDate,block.created_local,block.remaining]);
 }
}
