// Mutations publish only after their database transaction has committed.
const listeners=new Set<()=>void>();
export function subscribeReminderChanges(fn:()=>void){listeners.add(fn);return ()=>{listeners.delete(fn);};}
export function remindersChanged(){for(const listener of listeners){try{listener();}catch{/* notification failures must not break saving */}}}
