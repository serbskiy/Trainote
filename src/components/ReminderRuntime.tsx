import {useEffect} from 'react';
import {AppState,Platform} from 'react-native';
import {syncTrainingBlocks} from '@/db/blocks';
import {clearLocalReminders,installNotificationHandler,refreshLocalReminders} from '@/utils/localReminders';
import {subscribeReminderChanges} from '@/utils/reminderChanges';
export function ReminderRuntime(){
 useEffect(()=>{
  if(Platform.OS==='web')return;
  installNotificationHandler();
  let active=true;
  const refresh=()=>{void syncTrainingBlocks().then(()=>{if(active)return refreshLocalReminders();}).catch(()=>{/* Retry on next activity. */});};
  const unsubscribe=subscribeReminderChanges(refresh);
  const sub=AppState.addEventListener('change',state=>{if(state==='active')refresh();});
  refresh();
  const interval=setInterval(()=>{if(AppState.currentState==='active')refresh();},60000);
  return ()=>{active=false;clearInterval(interval);unsubscribe();sub.remove();void clearLocalReminders().catch(()=>{});};
 },[]);
 return null;
}
