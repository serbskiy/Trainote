// No arbitrary payloads, client IDs, text, URL parameters, device identifiers or coordinates.
export const PILOT_SCREENS=['home','calendar','clients','progress','analytics','settings','journal-edit','training-notes','training-blocks','import-data','import-table','workout-templates','exercise-catalog','notification-settings','backup','help'] as const;
export const PILOT_ACTIONS=['app_active','app_background','journal_save_attempt','journal_save_ok','journal_save_error','block_save_attempt','block_save_ok','block_save_error','calendar_save_ok','calendar_save_error','calendar_status_ok','calendar_status_error','import_preview_ok','import_preview_error','import_download_ok','import_download_error','import_commit_ok','import_commit_error'] as const;
type Screen=typeof PILOT_SCREENS[number];type Action=typeof PILOT_ACTIONS[number];
export type PilotEvent={at:string;kind:'screen';code:Screen}|{at:string;kind:'action';code:Action};
export type PilotLog={version:1;started:number;until:number;stopped:boolean;dropped:number;events:PilotEvent[]};
export const PILOT_DAYS=7,MAX_EVENTS=2000;
const DAY=86400000;
export function newPilotLog(now:number):PilotLog{return {version:1,started:now,until:now+PILOT_DAYS*DAY,stopped:false,dropped:0,events:[]};}
export function pilotScreen(path:string):Screen|null{const name=path==='/'?'home':path.replace(/^\/(?:\(tabs\)\/)?/,'');return (PILOT_SCREENS as readonly string[]).includes(name)?name as Screen:null;}
export function appendPilotEvent(log:PilotLog,kind:'screen'|'action',code:string,now:number):PilotLog{
 if(log.stopped||now<log.started||now>=log.until)return log;
 if(!(kind==='screen'?PILOT_SCREENS:PILOT_ACTIONS as readonly string[]).some(x=>x===code))return log;
 if(log.events.length>=MAX_EVENTS)return {...log,dropped:log.dropped+1};
 return {...log,events:[...log.events,{at:new Date(now).toISOString(),kind,code} as PilotEvent]};
}
export function parsePilotLog(raw:string|null):PilotLog|null{
 if(!raw)return null;try{const x=JSON.parse(raw);if(x.version!==1||!Number.isSafeInteger(x.started)||x.until!==x.started+PILOT_DAYS*DAY||typeof x.stopped!=='boolean'||!Number.isSafeInteger(x.dropped)||x.dropped<0||!Array.isArray(x.events)||x.events.length>MAX_EVENTS)return null;
 const events:PilotEvent[]=[];for(const e of x.events){if(!e||typeof e.at!=='string'||!Number.isFinite(Date.parse(e.at))||Date.parse(e.at)<x.started||Date.parse(e.at)>=x.until||!(e.kind==='screen'?(PILOT_SCREENS as readonly string[]).includes(e.code):e.kind==='action'&&(PILOT_ACTIONS as readonly string[]).includes(e.code)))return null;events.push({at:e.at,kind:e.kind,code:e.code});}
 return {version:1,started:x.started,until:x.until,stopped:x.stopped,dropped:x.dropped,events};
 }catch{return null;}
}
