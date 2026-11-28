import {getDatabase} from './database';
import {reconcileOnConnection} from './blocks';
import {readScheduleSnapshot,assertScheduleRange,type ScheduleEvent} from './scheduleSnapshot';
import {validateAnalyticsRange} from '@/utils/trainerAnalytics';
import {localDateKey} from '@/utils/calendarDate';
export type AnalyticsSnapshot={events:ScheduleEvent[];debits:{event_id:string;client_id:string}[]};
export async function getAnalyticsSnapshot(from:string,to:string):Promise<AnalyticsSnapshot>{
 assertScheduleRange(from,to);
 const issue=validateAnalyticsRange(from,to,localDateKey(new Date()));if(issue)throw Error(issue);
 const db=await getDatabase();let snapshot:AnalyticsSnapshot={events:[],debits:[]};
 await db.withExclusiveTransactionAsync(async tx=>{
  await reconcileOnConnection(tx);
  const events=await readScheduleSnapshot({all:<T>(sql:string,params:(string|number|null)[]=[])=>tx.getAllAsync<T>(sql,params)},from,to);
  const debits=await tx.getAllAsync<{event_id:string;client_id:string}>('SELECT d.event_id,d.client_id FROM block_debits d JOIN schedule_events e ON e.id=d.event_id WHERE e.date BETWEEN ? AND ?',[from,to]);
  snapshot={events,debits};
 });return snapshot;
}
