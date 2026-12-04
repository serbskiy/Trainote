// Wall-clock based: the timer catches up after background suspension.
export const MAX_REST_SECONDS=1800;
export function restRemaining(deadline:number,now:number){return Math.max(0,Math.min(MAX_REST_SECONDS,Math.ceil((deadline-now)/1000)));}
export function restDeadline(now:number,seconds:number){if(!Number.isSafeInteger(seconds)||seconds<1||seconds>MAX_REST_SECONDS)throw Error('Отдых от 1 до 1800 секунд');return now+seconds*1000;}
export function adjustRest(deadline:number,now:number,delta:number){return now+Math.max(0,Math.min(MAX_REST_SECONDS,restRemaining(deadline,now)+delta))*1000;}
export function formatRest(seconds:number){return String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');}
