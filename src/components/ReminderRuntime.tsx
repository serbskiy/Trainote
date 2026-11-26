import {useEffect} from 'react';
import {AppState,Platform} from 'react-native';
import {clearLocalReminders,installNotificationHandler,refreshLocalReminders} from '@/utils/localReminders';
import {subscribeReminderChanges} from '@/utils/reminderChanges';
export function ReminderRuntime(){
 useEffect(()=>{
  if(Platform.OS==='web')return;
  installNotificationHandler();
  const refresh=()=>{void refreshLocalReminders().catch(()=>{/* Native delivery is optional, logging must remain usable. */});};
  const unsubscribe=subscribeReminderChanges(refresh);
  const sub=AppState.addEventListener('change',state=>{if(state==='active')refresh();});
  refresh();
  return ()=>{unsubscribe();sub.remove();void clearLocalReminders().catch(()=>{});};
 },[]);
 return null;
}
