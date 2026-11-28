import React,{useEffect,useRef,useState,type ReactNode} from 'react';
import {Platform,View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useTheme} from '@/hooks/useTheme';
import {Text} from '@/components/Text';
import {StartupBrand} from '@/components/StartupBrand';
import {Button} from '@/components/Button';
import {maintenanceStorage} from './maintenanceStorage';
import {parseMaintenanceIntent} from './maintenanceStartup';
import {createNativeMaintenanceRuntime} from './maintenanceRuntime';
import {MaintenanceRestoreScreen} from './MaintenanceRestoreScreen';
import {Alert} from '@/utils/platformAlert';
import {nativeArchiveEnabled} from './archiveFeature';
import {localAcceptance,type MaintenanceLease} from '../db/workspace';
type Runtime=ReturnType<typeof createNativeMaintenanceRuntime>;
type State='loading'|'normal'|'maintenance'|'blocked'|'restart';
// Always outside WorkspaceGate/ClientsProvider. No marker is written by the UI yet.
// Until native restore acceptance, this screen only verifies and exits maintenance.
export function MaintenanceStartupGate({children}:{children:ReactNode}){
 const {colors}=useTheme();
 const [state,setState]=useState<State>(()=>Platform.OS==='web'?'normal':'loading');
 const [busy,setBusy]=useState(false);
 const settling=useRef(false),canceling=useRef(false);
 const enabled=nativeArchiveEnabled;
 const active=useRef<{runtime:Runtime;lease:MaintenanceLease}|null>(null);
 const [reservation,setReservation]=useState<{runtime:Runtime;lease:MaintenanceLease}|null>(null);
 useEffect(()=>{
  if(Platform.OS==='web')return;
  let alive=true,revoked=false;
  settling.current=true;
  let runtime:Runtime|null=null;
  void (async()=>{
   try{
    const intent=parseMaintenanceIntent(await maintenanceStorage.read());
    if(!alive)return;
    if(!intent){setState('normal');return;}
    if(localAcceptance){setState('blocked');return;}
    runtime=createNativeMaintenanceRuntime(intent,()=>{revoked=true;if(alive)setState('blocked');});
    const result=await runtime.controller.startup();
    if(!alive||revoked)return;
    if(result.kind!=='maintenance')throw Error('Maintenance marker changed');
    const reserved={runtime,lease:result.lease};
    active.current=reserved;setReservation(reserved);
    setState('maintenance');
   }catch{if(alive)setState('blocked');}finally{settling.current=false;}
  })();
  return ()=>{alive=false;runtime?.dispose();active.current=null;};
 },[]);
 async function exit(){
  const value=active.current;if(!value||busy)return;
  setBusy(true);
  try{
   await value.runtime.controller.finish(value.lease);
   active.current=null;setReservation(null);setState('restart');
  }catch{setState('blocked');}
  finally{setBusy(false);}
 }
 async function discardIntent(){
  if(localAcceptance||settling.current||canceling.current||active.current)return;
  canceling.current=true;setBusy(true);
  try{await maintenanceStorage.clear();setState('restart');}catch{setState('blocked');}finally{canceling.current=false;setBusy(false);}
 }
 if(state==='loading')return <StartupBrand message="Проверяем рабочее пространство…"/>;
 if(state==='normal')return <>{children}</>;
 if(enabled&&state==='maintenance'&&reservation)return <SafeAreaView style={{flex:1,backgroundColor:colors.background}}><MaintenanceRestoreScreen runtime={reservation.runtime} lease={reservation.lease} onExit={()=>{active.current=null;setState('restart');}}/></SafeAreaView>;
 return <SafeAreaView style={{flex:1,backgroundColor:colors.background}}>
  <View style={{flex:1,justifyContent:'center',padding:24,gap:16}}>
   <Text variant="h2" align="center">{state==='maintenance'?'Режим обслуживания':state==='restart'?'Перезапустите приложение':'Обслуживание приостановлено'}</Text>
   <Text color="secondary" align="center">{state==='maintenance'?'Аккаунт проверен. Обычная рабочая база заблокирована. Восстановление больших архивов пока не активировано.':state==='restart'?'Полностью закройте приложение и откройте снова. Данные обслуживания больше не открыты.':'Не удалось подтвердить доступ. Не очищайте хранилище. Проверьте подключение и перезапустите приложение.'}</Text>
   {state==='maintenance'?<Button title="Выйти из обслуживания" loading={busy} onPress={()=>void exit()}/>:null}
   {state==='blocked'&&!reservation&&!localAcceptance?<Button title="Отменить запрос обслуживания" variant="secondary" loading={busy} onPress={()=>Alert.alert('Отменить обслуживание?','Удаляется только запрос на обслуживание. Рабочая база и состояние удаления аккаунта не меняются.',[{text:'Назад',style:'cancel'},{text:'Отменить запрос',onPress:()=>void discardIntent()}])}/>:null}
  </View>
 </SafeAreaView>;
}
