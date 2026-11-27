import React,{useEffect,useState,useRef} from 'react';
import {AppState,Platform,View,Vibration,TouchableOpacity} from 'react-native';
import {useTheme} from '@/hooks/useTheme';
import {Text} from '@/components/Text';
import {Button} from '@/components/Button';
import {MaterialCommunityIcons} from '@expo/vector-icons';
import {scheduleRestNotification,cancelRestNotification} from '@/utils/localReminders';
import {adjustRest,formatRest,restDeadline,restRemaining} from '@/utils/restTimer';
export function RestTimer({disabled=false}:{disabled?:boolean}){
 const {colors}=useTheme();
 const [preset,setPreset]=useState(120),[deadline,setDeadline]=useState<number|null>(null),[now,setNow]=useState(0),[done,setDone]=useState(false);
 const finished=useRef<number|null>(null),scheduled=useRef(false),sequence=useRef(0);
 const [backgroundAlert,setBackgroundAlert]=useState(false);
 const [expanded,setExpanded]=useState(false);
 useEffect(()=>()=>{sequence.current++;void cancelRestNotification().catch(()=>{});},[]);
 const schedule=(target:number)=>{const request=++sequence.current;scheduled.current=false;setBackgroundAlert(false);void scheduleRestNotification(target).then(ok=>{if(sequence.current===request){scheduled.current=ok;setBackgroundAlert(ok);}}).catch(()=>{});};
 const stop=()=>{sequence.current++;scheduled.current=false;setBackgroundAlert(false);void cancelRestNotification().catch(()=>{});setDeadline(null);setDone(false);};
 const remaining=deadline===null?0:restRemaining(deadline,now);
 useEffect(()=>{
  if(deadline===null)return;
  const tick=()=>{const current=Date.now();setNow(current);if(current>=deadline&&finished.current!==deadline){finished.current=deadline;setDone(true);setDeadline(null);if(!scheduled.current&&Platform.OS!=='web'&&AppState.currentState==='active')Vibration.vibrate();}};
  tick();const timer=setInterval(tick,250);const sub=AppState.addEventListener('change',state=>{if(state==='active')tick();});
  return()=>{clearInterval(timer);sub.remove();};
 },[deadline]);
 const start=()=>{const t=Date.now();setNow(t);setDone(false);finished.current=null;const next=restDeadline(t,preset);setDeadline(next);schedule(next);};
 const adjust=(delta:number)=>{if(deadline===null)return;const t=Date.now();setNow(t);const next=adjustRest(deadline,t,delta);setDeadline(next);schedule(next);};
 return <View style={{backgroundColor:colors.surface,borderTopWidth:1,borderColor:colors.border,paddingHorizontal:12,paddingVertical:6,gap:6}}>
  {deadline===null&&!expanded?<View style={{flexDirection:'row',alignItems:'center',gap:8}}><TouchableOpacity accessibilityRole="button" accessibilityLabel="Настроить таймер отдыха" accessibilityState={{expanded:false}} onPress={()=>setExpanded(true)} style={{flex:1,minHeight:44,flexDirection:'row',alignItems:'center',gap:8}}><MaterialCommunityIcons name="timer-outline" size={22} color={colors.accent}/><View style={{flex:1,minWidth:0}}><Text weight="medium">{done?'Отдых завершён':'Таймер отдыха'}</Text><Text variant="caption" color="secondary">{formatRest(preset)}</Text></View><MaterialCommunityIcons name="chevron-up" size={20} color={colors.textSecondary}/></TouchableOpacity><Button title="Старт" size="sm" variant="secondary" disabled={disabled} onPress={start}/></View>:<>
  {deadline===null?<><View style={{flexDirection:'row',alignItems:'center',gap:4,flexWrap:'wrap'}}><TouchableOpacity accessibilityRole="button" accessibilityLabel="Свернуть таймер отдыха" accessibilityState={{expanded:true}} onPress={()=>setExpanded(false)} style={{flex:1,minHeight:44,flexDirection:'row',alignItems:'center',gap:6}}><Text weight="medium" style={{flex:1}}>{done?'Отдых завершён':'Отдых'}</Text><MaterialCommunityIcons name="chevron-down" size={20} color={colors.textSecondary}/></TouchableOpacity>{[60,90,120,180].map(s=><Button key={s} title={String(s)+'с'} size="sm" variant={preset===s?'primary':'ghost'} disabled={disabled} onPress={()=>setPreset(s)}/>)}</View><Button title={'Старт · '+formatRest(preset)} size="sm" variant="secondary" disabled={disabled} onPress={start}/></>:<View style={{flexDirection:'row',alignItems:'center',gap:8}}><Button title="−15" size="sm" variant="secondary" onPress={()=>adjust(-15)}/><View style={{flex:1,alignItems:'center'}}><Text variant="caption" color="secondary">Отдых</Text><Text variant="h2">{formatRest(remaining)}</Text></View><Button title="+15" size="sm" variant="secondary" onPress={()=>adjust(15)}/><Button title="Стоп" size="sm" variant="ghost" onPress={stop}/></View>}
  </>}
  {deadline!==null?<Text variant="caption" color="secondary">{backgroundAlert?'Системный сигнал запланирован.':'Сигнал в приложении. Для фонового сигнала разрешите уведомления в настройках Trainote.'}</Text>:null}
 </View>;
}
