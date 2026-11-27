import React,{useEffect,useRef,useState} from 'react';
import {KeyboardAvoidingView,Platform,View} from 'react-native';
import {File} from 'expo-file-system';
import {FormScroll} from '@/components/FormScroll';
import {Text} from '@/components/Text';
import {Button} from '@/components/Button';
import {Input} from '@/components/Input';
import {Alert} from '@/utils/platformAlert';
import {normalizeBackupKey} from '@/utils/backupEnvelope';
import {TABLE_ORDER} from '@/utils/backup';
import {MAX_ARCHIVE_FILE_BYTES} from '@/utils/archiveFileIO';
import {prepareNativeRestore} from '@/db/nativeArchive';
import {createRestoreFlow,type RestorePreview,type RestoreMode} from '@/db/restoreFlow';
import type {MaintenanceLease} from '@/db/workspace';
import type {createNativeMaintenanceRuntime} from './maintenanceRuntime';
// Candidate screen, exposed only in explicit native development builds.
export function MaintenanceRestoreScreen({runtime,lease,onExit}:{runtime:ReturnType<typeof createNativeMaintenanceRuntime>;lease:MaintenanceLease;onExit:()=>void}){
 const [flow]=useState(()=>createRestoreFlow<File>((file,key,cancel)=>prepareNativeRestore(file,key,lease,()=>runtime.controller.assertActive(lease),cancel),()=>runtime.controller.reverify(lease),()=>runtime.controller.finish(lease)));
 const [file,setFile]=useState<File|null>(null),[key,setKey]=useState('');
 const [preview,setPreview]=useState<RestorePreview|null>(null),[busy,setBusy]=useState(false);
 const [message,setMessage]=useState(''),[error,setError]=useState(''),[committed,setCommitted]=useState(false);
 const alive=useRef(false),running=useRef(false),generation=useRef(0);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;generation.current++;flow.cancel();};},[flow]);
 async function run(work:()=>Promise<void>){
  if(!alive.current||running.current)return;running.current=true;setBusy(true);setError('');
  try{await work();}catch{if(alive.current)setError('Операция не завершена. Проверьте файл, ключ и доступ к аккаунту. Если запись была начата, перезапустите приложение и проверьте данные.');}
  finally{running.current=false;if(alive.current)setBusy(false);}
 }
 function reset(){generation.current++;flow.cancel();setPreview(null);setMessage('');}
 async function pick(){
  reset();setFile(null);setKey('');
  const token=generation.current;
  const result=await File.pickFileAsync({multipleFiles:false});
  if(result.canceled||!alive.current||token!==generation.current)return;
  if(!result.result.size||result.result.size>MAX_ARCHIVE_FILE_BYTES)throw Error('Invalid archive size');
  setFile(result.result);
 }
 async function inspect(){
  if(!file)return;
  reset();const token=generation.current;const summary=await flow.preview(file,normalizeBackupKey(key));
  if(alive.current&&token===generation.current){setPreview(summary);setKey('');}
 }
 function confirm(mode:RestoreMode){
  if(!preview||running.current)return;
  const token=generation.current;
  Alert.alert(mode==='replace'?'Заменить все рабочие данные?':'Перенести в пустое пространство?',mode==='replace'?'Текущие данные будут заменены. Убедитесь, что у вас есть отдельная резервная копия.':'Перенос разрешён только в полностью пустую базу.',[{text:'Отмена',style:'cancel'},{text:mode==='replace'?'Заменить':'Перенести',style:mode==='replace'?'destructive':'default',onPress:()=>void run(async()=>{
   if(token!==generation.current||!alive.current)return;
   generation.current++;setPreview(null);await flow.restore(mode,true);
   if(alive.current){setCommitted(true);setMessage('Данные восстановлены. Выйдите из обслуживания и перезапустите приложение.');}
  })}]);
 }
 async function exit(){
  await flow.exit();if(alive.current)onExit();
 }
 const count=(table:typeof TABLE_ORDER[number])=>preview?.counts[TABLE_ORDER.indexOf(table)]??0;
 return <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}>
  <FormScroll keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:24,gap:12}}>
   <Text variant="h2">Восстановление архива</Text>
   <Text color="secondary">Рабочая база изолирована. Используйте только свой зашифрованный архив.</Text>
   {!committed&&<>
    <Button title="Выбрать архив" disabled={busy} onPress={()=>void run(pick)}/>
    {file&&<Text variant="bodySmall">Файл выбран · {Math.round(file.size/1024)} КиБ</Text>}
    <Input label="Ключ восстановления" value={key} onChangeText={v=>{reset();setKey(v);}} secureTextEntry autoCorrect={false} autoCapitalize="none" disabled={busy}/>
    <Button title="Проверить архив" disabled={!file||!key.trim()||busy} onPress={()=>void run(inspect)}/>
    {preview&&<View style={{gap:8}}>
     <Text color="success">Шифрование и целостность проверены. Связи данных будут проверены внутри транзакции.</Text>
     <Text>Подопечные: {count('clients')} · Тренировки: {count('journal_sessions')} · Подходы: {count('journal_sets')}</Text>
     <Button title="Перенести в пустую базу" disabled={busy} onPress={()=>confirm('empty')}/>
     <Button title="Заменить данные" variant="danger" disabled={busy} onPress={()=>confirm('replace')}/>
    </View>}
   </>}
   {busy&&<Button title="Запросить отмену" variant="secondary" onPress={()=>{generation.current++;flow.cancel();setPreview(null);setMessage('Отмена запрошена. Дождитесь завершения операции.');}}/>}
   {message?<Text color="secondary">{message}</Text>:null}{error?<Text color="error">{error}</Text>:null}
   <Button title="Выйти из обслуживания" disabled={busy} onPress={()=>void run(exit)}/>
  </FormScroll>
 </KeyboardAvoidingView>;
}
