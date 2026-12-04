import React,{useEffect,useState,type ReactNode} from 'react';
import {Platform,View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useTheme} from '@/hooks/useTheme';
import {Text} from '@/components/Text';
import {StartupBrand} from '@/components/StartupBrand';
import {Button} from '@/components/Button';
import {deletionStorage} from './deletionStorage';
import {nativeDeletionEnabled} from './deletionFeature';
import {ColdDeletionScreen} from './ColdDeletionScreen';
import {inspectDeletionStartup,type DeletionStartupState} from './deletionStartupState';

// Mounted outside the account/workspace gate so no SQLite consumer is mounted
// until native durable deletion state has been read successfully.
export function DeletionStartupGate({children}:{children:ReactNode}){
 const {colors}=useTheme();
 const [state,setState]=useState<DeletionStartupState|'loading'>(()=>Platform.OS==='web'?'ready':'loading');
 const [attempt,setAttempt]=useState(0);
 useEffect(()=>{
  if(Platform.OS==='web')return;
  let alive=true;
  void inspectDeletionStartup(deletionStorage.read).then(result=>{if(alive)setState(result);});
  return ()=>{alive=false;};
 },[attempt]);
 if(state==='loading')return <StartupBrand message="Проверяем локальные данные…"/>;
 if(state==='ready')return <>{children}</>;
 if(state==='pending'&&nativeDeletionEnabled)return <ColdDeletionScreen/>;
 return <SafeAreaView style={{flex:1,backgroundColor:colors.background}}>
  <View style={{flex:1,justifyContent:'center',padding:24,gap:16}}>
   <Text variant="h2" align="center">{state==='pending'?'Удаление аккаунта не завершено':'Не удалось проверить состояние аккаунта'}</Text>
   <Text color="secondary" align="center">{state==='pending'?'Доступ к рабочему пространству приостановлен. Не удаляйте приложение и не очищайте хранилище до завершения операции.':'Локальные данные не удалены. Разблокируйте устройство и повторите проверку.'}</Text>
   <Button title="Повторить проверку" onPress={()=>{setState('loading');setAttempt(n=>n+1);}}/>
  </View>
 </SafeAreaView>;
}
