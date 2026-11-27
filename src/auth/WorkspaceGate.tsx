import React,{useEffect,useRef,useState,type ReactNode} from 'react';
import {AppState,Platform,View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import type {Session} from '@supabase/supabase-js';
import {supabase,authMisconfigured} from './client';
import {recoveryPending} from './recoveryState';
import {clearLocalReminders} from '@/utils/localReminders';
import {workspaceLock} from '@/db/workspace';
import {useTheme} from '@/hooks/useTheme';
import {Text} from '@/components/Text';
import AccountScreen from '../../app/account';
import {parseDeletionRecord} from '@/auth/deletionCoordinator';
import {deletionStorage} from '@/auth/deletionStorage';

type Gate={kind:'loading'|'signedOut'|'recovery'|'restart'|'error'}|{kind:'active';owner:string|null};
// Unconfigured installations retain the old standalone database, including browser CI.
if(!supabase&&!authMisconfigured)workspaceLock.select(null);
export function WorkspaceGate({children}:{children:ReactNode}){
 const {colors}=useTheme();
 const [gate,setGate]=useState<Gate>(()=>authMisconfigured?{kind:'error'}:supabase?{kind:'loading'}:{kind:'active',owner:null});
 const ownerRef=useRef<string|null>(null);
 useEffect(()=>{
  const client=supabase;if(!client)return;
  let initialized=false,alive=true;
  let blocked=false;
  const timeout=setTimeout(()=>{if(!initialized)setGate({kind:'error'});},20000);
  const {data:{subscription}}=client.auth.onAuthStateChange((event,session)=>{
   const id=session?.user.id??null;ownerRef.current=id;
   if(blocked)return;
   if(!id){
    if(event==='SIGNED_OUT'||event==='INITIAL_SESSION'){
     initialized=true;clearTimeout(timeout);
     if(workspaceLock.current()){blocked=true;setGate({kind:'restart'});}
     else setGate({kind:'signedOut'});
    }
    return;
   }
   if(event==='PASSWORD_RECOVERY'&&workspaceLock.current()){blocked=true;setGate({kind:'restart'});return;}
   if(workspaceLock.current()){
    try{workspaceLock.select(id);}catch{blocked=true;setGate({kind:'restart'});}
    return;
   }
   if(event==='INITIAL_SESSION'){
    initialized=true;clearTimeout(timeout);
    // Storage check is outside the SDK callback's lock; never open a pending recovery session.
    void recoveryPending().then(pending=>{if(!alive||blocked||ownerRef.current!==id)return;if(pending){setGate({kind:'recovery'});return;}try{workspaceLock.select(id);setGate({kind:'active',owner:id});}catch{blocked=true;setGate({kind:'error'});}},()=>{if(alive&&!blocked){blocked=true;setGate({kind:'error'});}});
   }
  });
  // Check for pending account deletion - block workspace activation if deletion is in progress
  ;(async ()=>{try{const record=parseDeletionRecord(await deletionStorage.read());if(record&&record.phase==='pending'){setGate({kind:'restart'});}}catch{}})();
  const app=Platform.OS==='web'?null:AppState.addEventListener('change',state=>{if(state==='active')client.auth.startAutoRefresh();else client.auth.stopAutoRefresh();});
  return()=>{alive=false;clearTimeout(timeout);subscription.unsubscribe();app?.remove();};
 },[]);
 useEffect(()=>{if(gate.kind==='signedOut'||gate.kind==='recovery'||gate.kind==='restart'||gate.kind==='error')void clearLocalReminders().catch(()=>{});},[gate.kind]);
 async function open(session:Session){
  try{if(await recoveryPending()){setGate({kind:'recovery'});return;}}catch{setGate({kind:'error'});return;}
  if(ownerRef.current!==session.user.id){setGate({kind:'error'});return;}
  try{workspaceLock.select(session.user.id);setGate({kind:'active',owner:session.user.id});}catch{setGate({kind:'restart'});}
 }
 if(gate.kind==='active')return <React.Fragment key={gate.owner??'legacy'}>{children}</React.Fragment>;
 if(gate.kind==='signedOut'||gate.kind==='recovery')return <AccountScreen key={gate.kind} standalone recoveryRequired={gate.kind==='recovery'} onOpenWorkspace={session=>void open(session)}/>;
 return <SafeAreaView style={{flex:1,backgroundColor:colors.background}}><View style={{flex:1,justifyContent:'center',alignItems:'center',padding:28,gap:12}}>
  <Text variant="h2" align="center">{gate.kind==='loading'?'Загрузка аккаунта…':gate.kind==='restart'?'Смена рабочего пространства':'Не удалось открыть аккаунт'}</Text>
  <Text color="secondary" align="center">{gate.kind==='loading'?'Проверяем сохранённую сессию.':gate.kind==='restart'?'Чтобы данные разных тренеров не смешались, полностью закройте приложение и откройте его снова. На ПК обновите страницу. Данные не удаляются.':'Проверьте сервер и перезапустите приложение. Локальные данные не удалены.'}</Text>
 </View></SafeAreaView>;
}
