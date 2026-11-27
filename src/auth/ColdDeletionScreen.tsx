import React,{useEffect,useRef,useState} from 'react';
import {KeyboardAvoidingView,Platform} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {FormScroll} from '@/components/FormScroll';
import {Text} from '@/components/Text';
import {Button} from '@/components/Button';
import {Input} from '@/components/Input';
import {Alert} from '@/utils/platformAlert';
import {useTheme} from '@/hooks/useTheme';
import {nativeDeletion} from './nativeDeletion';
type Phase='queued'|'pending'|'confirmed'|'none';
export function ColdDeletionScreen(){
 const {colors}=useTheme();
 const [phase,setPhase]=useState<Phase|null>(null),[busy,setBusy]=useState(true),[password,setPassword]=useState(''),[confirm,setConfirm]=useState(''),[error,setError]=useState(''),[finished,setFinished]=useState(false);
 const alive=useRef(false),running=useRef(false);
 async function run(action:'status'|'delete'|'cancel',secret=''){
  if(!alive.current||running.current)return;
  running.current=true;setBusy(true);setError('');setPassword('');setConfirm('');
  try{
   const ctl=nativeDeletion();
   if(action==='cancel'){await ctl.cancelQueued();if(alive.current)setFinished(true);return;}
   const result=await ctl.advance(action==='delete'?secret:undefined);
   if(alive.current){if(result==='complete'||result==='none')setFinished(true);else setPhase(result);}
  }catch{if(alive.current){setError('Операция не подтверждена. Данные могут оставаться на устройстве. Проверьте связь и повторите проверку состояния.');try{setPhase(await nativeDeletion().inspect());}catch{/* remain blocked */}}}
  finally{running.current=false;if(alive.current)setBusy(false);}
 }
 useEffect(()=>{
  alive.current=true;let current=true;
  void (async()=>{
   // Wait for the asynchronous storage read before publishing render state.
   await Promise.resolve();if(!current)return;
   running.current=true;
   try{
    const result=await nativeDeletion().inspect();
    if(current){if(result==='none')setFinished(true);else setPhase(result);}
   }catch{if(current)setError('Не удалось прочитать состояние удаления. Повторите проверку.');}
   finally{if(current){running.current=false;setBusy(false);}}
  })();
  return()=>{current=false;alive.current=false;};
 },[]);
 function confirmDeletion(){
  if(!password||confirm!=='УДАЛИТЬ'||busy)return;
  const secret=password;
  Alert.alert('Удалить аккаунт безвозвратно?','Удалится аккаунт и его локальная рабочая база. Отдельно сохранённые архивы останутся у вас.',[{text:'Отмена',style:'cancel'},{text:'Удалить',style:'destructive',onPress:()=>void run('delete',secret)}]);
 }
 return <SafeAreaView style={{flex:1,backgroundColor:colors.background}}>
  <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}>
   <FormScroll keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:24,gap:16}}>
    <Text variant="h2">{finished?'Перезапустите приложение':'Удаление аккаунта'}</Text>
    <Text color="secondary">{finished?'Операция завершена или запрос отменён. Полностью закройте приложение и откройте снова.':'Обычная рабочая база заблокирована. Локальные данные удаляются только после подтверждения сервера. Используйте только тестовый аккаунт.'}</Text>
    {!finished&&<>
     {phase==='queued'||phase==='pending'?<>
      <Text color="warning">{phase==='queued'?'Запрос ещё не отправлен на сервер.':'Запрос мог быть отправлен. Сначала проверьте состояние; повтор использует тот же идентификатор.'}</Text>
      <Input label="Пароль аккаунта" value={password} onChangeText={setPassword} secureTextEntry autoCorrect={false} autoCapitalize="none" disabled={busy}/>
      <Input label="Введите УДАЛИТЬ" value={confirm} onChangeText={setConfirm} autoCorrect={false} disabled={busy}/>
      <Button title="Подтвердить удаление" variant="danger" disabled={busy||!password||confirm!=='УДАЛИТЬ'} onPress={confirmDeletion}/>
      {phase==='queued'?<Button title="Отменить неотправленный запрос" variant="secondary" disabled={busy} onPress={()=>void run('cancel')}/>:null}
     </>:null}
     <Button title="Проверить состояние и завершить очистку" loading={busy} onPress={()=>void run('status')}/>
    </>}
    {error?<Text color="error">{error}</Text>:null}
   </FormScroll>
  </KeyboardAvoidingView>
 </SafeAreaView>;
}
