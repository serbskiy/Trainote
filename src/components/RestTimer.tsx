import React,{useEffect,useState,useRef} from 'react';
import {AppState,Platform,View,Vibration} from 'react-native';
import {useTheme} from '@/hooks/useTheme';
import {Text} from '@/components/Text';
import {Button} from '@/components/Button';
import {adjustRest,formatRest,restDeadline,restRemaining} from '@/utils/restTimer';
export function RestTimer({disabled=false}:{disabled?:boolean}){
 const {colors}=useTheme();
 const [preset,setPreset]=useState(120),[deadline,setDeadline]=useState<number|null>(null),[now,setNow]=useState(Date.now()),[done,setDone]=useState(false);
 const finished=useRef<number|null>(null);
 const remaining=deadline===null?0:restRemaining(deadline,now);
 useEffect(()=>{
  if(deadline===null)return;
  const tick=()=>{const current=Date.now();setNow(current);if(current>=deadline&&finished.current!==deadline){finished.current=deadline;setDone(true);setDeadline(null);if(Platform.OS!=='web'&&AppState.currentState==='active')Vibration.vibrate();}};
  tick();const timer=setInterval(tick,250);const sub=AppState.addEventListener('change',state=>{if(state==='active')tick();});
  return()=>{clearInterval(timer);sub.remove();};
 },[deadline]);
 const start=()=>{const t=Date.now();setNow(t);setDone(false);finished.current=null;setDeadline(restDeadline(t,preset));};
 const adjust=(delta:number)=>{if(deadline===null)return;const t=Date.now();setNow(t);setDeadline(adjustRest(deadline,t,delta));};
 return <View style={{backgroundColor:colors.surface,borderTopWidth:1,borderColor:colors.border,padding:10,gap:6}}>
  {deadline===null?<><View style={{flexDirection:'row',alignItems:'center',gap:4,flexWrap:'wrap'}}><Text weight="medium" style={{flex:1}}>{done?'Отдых завершён':'Отдых между подходами'}</Text>{[60,90,120,180].map(s=><Button key={s} title={String(s)+'с'} size="sm" variant={preset===s?'primary':'ghost'} disabled={disabled} onPress={()=>setPreset(s)}/>)}</View><Button title={'Старт · '+formatRest(preset)} size="sm" variant="secondary" disabled={disabled} onPress={start}/></>:<View style={{flexDirection:'row',alignItems:'center',gap:8}}><Button title="−15" size="sm" variant="secondary" onPress={()=>adjust(-15)}/><View style={{flex:1,alignItems:'center'}}><Text variant="caption" color="secondary">Отдых</Text><Text variant="h2">{formatRest(remaining)}</Text></View><Button title="+15" size="sm" variant="secondary" onPress={()=>adjust(15)}/><Button title="Стоп" size="sm" variant="ghost" onPress={()=>{setDeadline(null);setDone(false);}}/></View>}
  {deadline!==null?<Text variant="caption" color="secondary">Фоновое системное оповещение пока не подключено.</Text>:null}
 </View>;
}
