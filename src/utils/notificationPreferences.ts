export const NOTIFICATION_PREFERENCES_KEY='trainote.notifications.preferences.v1';
export const UPCOMING_MINUTES=[5,10,15,30,45,60] as const;
export const DEFAULT_NOTIFICATION_PREFERENCES={
 enabled:true, upcoming:true, tomorrow:true, blocks:true, wellbeing:false,
 banner:true, sound:true, badge:true, autoComplete:true, upcomingMinutes:15,
};
export type NotificationPreferences=typeof DEFAULT_NOTIFICATION_PREFERENCES;
export type NotificationKey=Exclude<keyof NotificationPreferences,'upcomingMinutes'>;
export function readNotificationPreferences(raw:string|null):NotificationPreferences{
 const result={...DEFAULT_NOTIFICATION_PREFERENCES};
 if(!raw)return result;
 try{
  const value:unknown=JSON.parse(raw);
  if(!value||typeof value!=='object'||Array.isArray(value))return result;
  for(const key of Object.keys(result).filter(k=>k!=='upcomingMinutes') as NotificationKey[]){
   const item=(value as Record<string,unknown>)[key];
   if(typeof item==='boolean')result[key]=item;
  }
  const lead=(value as Record<string,unknown>).upcomingMinutes;
  if(typeof lead==='number'&&UPCOMING_MINUTES.some(n=>n===lead))result.upcomingMinutes=lead;
 }catch{/* use defaults for malformed storage */}
 return result;
}
