import * as Notifications from 'expo-notifications';
import {IosAuthorizationStatus,AndroidImportance} from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {Platform} from 'react-native';
import {getSchedule} from '@/db/schedule';
import {getTrainingBlocks} from '@/db/blocks';
import {readNotificationPreferences,NOTIFICATION_PREFERENCES_KEY} from './notificationPreferences';
import {reminderPlans,reminderRange} from './reminderPlans';
const PREFIX='trainote.reminder.';
const REST='trainote.rest';
const TEST='trainote.test';
let queue:Promise<unknown>=Promise.resolve();
function serial<T>(fn:()=>Promise<T>):Promise<T>{const next=queue.then(fn,fn);queue=next.catch(()=>{});return next;}
let revision=0;
async function prefs(){return readNotificationPreferences(await AsyncStorage.getItem(NOTIFICATION_PREFERENCES_KEY));}
function allowed(p:Notifications.NotificationPermissionsStatus){return p.granted||p.ios?.status===IosAuthorizationStatus.PROVISIONAL||p.ios?.status===IosAuthorizationStatus.EPHEMERAL;}
async function channel(){if(Platform.OS==='android')await Notifications.setNotificationChannelAsync('trainote',{name:'Trainote',importance:AndroidImportance.DEFAULT});}
export function installNotificationHandler(){
 Notifications.setNotificationHandler({handleNotification:async()=>{
  try{const p=await prefs();return {shouldShowBanner:p.enabled&&p.banner,shouldShowList:p.enabled,shouldPlaySound:p.enabled&&p.sound,shouldSetBadge:false};}
  catch{return {shouldShowBanner:false,shouldShowList:false,shouldPlaySound:false,shouldSetBadge:false};}
 }});
}
export async function getReminderPermission(){return allowed(await Notifications.getPermissionsAsync());}
export async function getPendingReminderCount(){return (await Notifications.getAllScheduledNotificationsAsync()).filter(n=>n.identifier.startsWith(PREFIX)).length;}
export function testReminder(){return serial(async()=>{
 const p=await prefs();if(!p.enabled||!await getReminderPermission())return false;
 await channel();await Notifications.cancelScheduledNotificationAsync(TEST);
 await Notifications.scheduleNotificationAsync({identifier:TEST,content:{title:'Trainote',body:'Проверка системных уведомлений',sound:p.sound?'default':false},trigger:{type:Notifications.SchedulableTriggerInputTypes.DATE,date:Date.now()+5000,channelId:'trainote'}});return true;
});}
export async function requestReminderPermission(){
 await channel();const p=await Notifications.getPermissionsAsync();
 if(allowed(p))return true;if(!p.canAskAgain)return false;
 return allowed(await Notifications.requestPermissionsAsync({ios:{allowAlert:true,allowSound:true,allowBadge:false}}));
}
export function clearLocalReminders(){
 ++revision;
 return serial(async()=>{for(const n of await Notifications.getAllScheduledNotificationsAsync())if(n.identifier.startsWith(PREFIX)||n.identifier===REST||n.identifier===TEST)await Notifications.cancelScheduledNotificationAsync(n.identifier);});
}
export function refreshLocalReminders(){
 const generation=++revision;
 return serial(async()=>{
  if(generation!==revision)return;
  const p=await prefs();
  const existing=(await Notifications.getAllScheduledNotificationsAsync()).filter(n=>n.identifier.startsWith(PREFIX));
  if(!p.enabled||!allowed(await Notifications.getPermissionsAsync())){
   for(const n of existing)await Notifications.cancelScheduledNotificationAsync(n.identifier);
   await Notifications.cancelScheduledNotificationAsync(REST);
   await Notifications.cancelScheduledNotificationAsync(TEST);
   return;
  }
  await channel();const now=Date.now(),{from,to}=reminderRange(now);
  const events=await getSchedule(from,to),blocks=await getTrainingBlocks();
  if(generation!==revision)return;
  // Identifier incorporates the trigger and sound preference. Unchanged requests remain scheduled.
  const desired=new Map(reminderPlans(events,blocks,p,now).map(r=>[PREFIX+r.key+'.'+r.at+'.'+Number(p.sound),r]));
  for(const n of existing)if(!desired.has(n.identifier))await Notifications.cancelScheduledNotificationAsync(n.identifier);else desired.delete(n.identifier);
  for(const [identifier,r] of desired){
   if(generation!==revision)return;if(r.at<=Date.now()+1000)continue;
   await Notifications.scheduleNotificationAsync({identifier,content:{title:r.title,body:r.body,sound:p.sound?'default':false},trigger:{type:Notifications.SchedulableTriggerInputTypes.DATE,date:r.at,channelId:'trainote'}});
  }
 });
}
export function cancelRestNotification(){return serial(async()=>{await Notifications.cancelScheduledNotificationAsync(REST);});}
export function scheduleRestNotification(deadline:number){
 return serial(async()=>{
  await Notifications.cancelScheduledNotificationAsync(REST);
  const p=await prefs();if(!p.enabled||deadline<=Date.now()+1000||!allowed(await Notifications.getPermissionsAsync()))return false;
  await channel();
  await Notifications.scheduleNotificationAsync({identifier:REST,content:{title:'Отдых завершён',body:'Можно переходить к следующему подходу.',sound:p.sound?'default':false},trigger:{type:Notifications.SchedulableTriggerInputTypes.DATE,date:deadline,channelId:'trainote'}});
  return true;
 });
}
