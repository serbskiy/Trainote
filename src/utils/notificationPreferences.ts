export const NOTIFICATION_PREFERENCES_KEY='trainote.notifications.preferences.v1';
export const DEFAULT_NOTIFICATION_PREFERENCES={
 enabled:true, upcoming:true, tomorrow:true, blocks:true, wellbeing:false,
 banner:true, sound:true, badge:true,
};
export type NotificationPreferences=typeof DEFAULT_NOTIFICATION_PREFERENCES;
export type NotificationKey=keyof NotificationPreferences;
export function readNotificationPreferences(raw:string|null):NotificationPreferences{
 const result={...DEFAULT_NOTIFICATION_PREFERENCES};
 if(!raw)return result;
 try{
  const value:unknown=JSON.parse(raw);
  if(!value||typeof value!=='object'||Array.isArray(value))return result;
  for(const key of Object.keys(result) as NotificationKey[]){
   const item=(value as Record<string,unknown>)[key];
   if(typeof item==='boolean')result[key]=item;
  }
 }catch{/* use defaults for malformed storage */}
 return result;
}
