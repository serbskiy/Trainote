// Per-event reference implementation for differential regression testing.
// Explicit completion now counts on the event date without waiting for the planned end.
const end="datetime(e.date || ' ' || e.time, '+' || e.duration || ' minutes')";
const start="datetime(e.date || ' ' || e.time)";
const eligible="e.kind IN ('personal','split','group','online') AND COALESCE(r.counted, CASE WHEN e.kind IN ('personal','split') THEN 1 ELSE 0 END)=1";
const window="e.date>=b.start_date AND (b.end_date IS NULL OR e.date<=b.end_date) AND "+start+">=b.created_local";
export async function reconcileBlocksReference(db,now){
 // Only scheduled events can be auto-completed; manual cancelled/no_show are never changed.
 await db.run("UPDATE schedule_events AS e SET status='completed',updated_at=? WHERE status='scheduled' AND e.date<=substr(?,1,10) AND duration>0 AND "+end+"<=?",[now,now,now]);
 // Explicit cleanup also works on SQLite connections with foreign_keys disabled.
 await db.run("DELETE FROM schedule_block_rules WHERE NOT EXISTS (SELECT 1 FROM schedule_events e WHERE e.id=schedule_block_rules.event_id)");
 await db.run("DELETE FROM block_debits AS d WHERE NOT EXISTS (SELECT 1 FROM schedule_events e JOIN schedule_participants p ON p.event_id=e.id AND p.client_id=d.client_id JOIN training_blocks b ON b.id=d.block_id AND b.client_id=p.client_id LEFT JOIN schedule_block_rules r ON r.event_id=e.id WHERE e.id=d.event_id AND e.status='completed' AND "+eligible+" AND "+window+" AND e.date<=substr(?,1,10))",[now]);
 const candidates=await db.all("SELECT e.id AS event_id,p.client_id,e.date,"+start+" AS started FROM schedule_events e JOIN schedule_participants p ON p.event_id=e.id JOIN clients c ON c.id=p.client_id LEFT JOIN schedule_block_rules r ON r.event_id=e.id LEFT JOIN block_debits d ON d.event_id=e.id AND d.client_id=p.client_id WHERE d.event_id IS NULL AND e.status='completed' AND "+eligible+" AND e.date<=substr(?,1,10) AND EXISTS (SELECT 1 FROM training_blocks b WHERE b.client_id=p.client_id AND b.closed=0 AND "+window+" AND b.initial_used+(SELECT COUNT(*) FROM block_debits used WHERE used.block_id=b.id)<b.total) ORDER BY e.date,e.time,e.id,p.client_id",[now]);
 for(const e of candidates){
  const [block]=await db.all("SELECT b.id FROM training_blocks b WHERE b.client_id=? AND b.closed=0 AND b.start_date<=? AND (b.end_date IS NULL OR b.end_date>=?) AND b.created_local<=? AND b.initial_used+(SELECT COUNT(*) FROM block_debits d WHERE d.block_id=b.id)<b.total ORDER BY CASE WHEN b.end_date IS NULL THEN 1 ELSE 0 END,b.end_date,b.start_date,b.created_local,b.id LIMIT 1",[e.client_id,e.date,e.date,e.started]);
  if(block)await db.run('INSERT OR IGNORE INTO block_debits(event_id,client_id,block_id) VALUES(?,?,?)',[e.event_id,e.client_id,block.id]);
 }
}
