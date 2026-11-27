import {FormScroll} from '@/components/FormScroll';
import React,{useState,useRef,useEffect} from 'react';
import {KeyboardAvoidingView,View,TextInput,Platform,TouchableOpacity,Text as NativeText} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useRouter} from 'expo-router';
import {useTheme} from '@/hooks/useTheme';
import {useClients} from '@/hooks/useClients';
import {Text} from '@/components/Text';
import {Input} from '@/components/Input';
import {newBackupKey,encryptBackup,decryptBackup} from '@/utils/backupCrypto';
import {parseEncryptedBackup,normalizeBackupKey,type EncryptedBackup} from '@/utils/backupEnvelope';
import {Button} from '@/components/Button';
import {HelpButton} from '@/components/HelpButton';
import {Alert} from '@/utils/platformAlert';
import {exportBackup,restoreBackup,transferBackup} from '@/db/backup';
import {parseBackup,backupSummary,MAX_BACKUP_LENGTH,type Backup} from '@/utils/backup';
import {saveBackupFile,openBackupFile} from '@/utils/backupFiles';
import {nativeArchiveEnabled} from '@/auth/archiveFeature';
import {prepareArchiveExport,requestNativeMaintenance} from '@/auth/archiveAccess';
export default function BackupScreen(){
 const {colors,spacing}=useTheme(),router=useRouter(),{refresh}=useClients();
 const [raw,setRaw]=useState(''),[preview,setPreview]=useState<Backup|null>(null),[saved,setSaved]=useState(false);
 const [busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState('');
 const web=Platform.OS==='web';
 const [archive,setArchive]=useState<Awaited<ReturnType<typeof prepareArchiveExport>>|null>(null);
 const [archiveConfirm,setArchiveConfirm]=useState(''),[archiveSaved,setArchiveSaved]=useState(false),[restartRequired,setRestartRequired]=useState(false);
 const archiveCancel=useRef<{aborted:boolean}|null>(null),archiveBusy=useRef(false);
 const [archiveSharing,setArchiveSharing]=useState(false);
 const alive=useRef(true),request=useRef(0);
 useEffect(()=>{alive.current=true;request.current++;return()=>{alive.current=false;if(archiveCancel.current)archiveCancel.current.aborted=true;};},[]);
 const [generatedKey,setGeneratedKey]=useState(''),[keyConfirm,setKeyConfirm]=useState(''),[keySaved,setKeySaved]=useState(false);
 const [encrypted,setEncrypted]=useState<EncryptedBackup|null>(null),[restoreKey,setRestoreKey]=useState('');
 const generate=async()=>{if(busy)return;setBusy(true);setError('');setMessage('');setKeyConfirm('');setKeySaved(false);setGeneratedKey('');try{const key=await newBackupKey();if(alive.current)setGeneratedKey(key);}catch{if(alive.current)setError('Не удалось создать ключ. Защищённая копия не создана.');}finally{if(alive.current)setBusy(false);}};
 const clearKey=()=>{setGeneratedKey('');setKeyConfirm('');setKeySaved(false);};
 const change=(v:string)=>{request.current++;setEncrypted(null);setRestoreKey('');setRaw(v);setPreview(null);setSaved(false);setError('');setMessage('');};
 const exportCopy=async()=>{
  if(busy||!generatedKey||!keySaved)return;setBusy(true);setError('');setMessage('');
  try{if(normalizeBackupKey(keyConfirm)!==generatedKey)throw Error('Ключи не совпадают. Проверьте сохранённый ключ.');const data=await encryptBackup(await exportBackup(),generatedKey);if(!alive.current)return;const done=await saveBackupFile(data);if(!alive.current)return;if(done){clearKey();setMessage(web?'Файл подготовлен к скачиванию. Проверьте папку загрузок.':Platform.OS==='ios'?'Файл передан системному меню. Проверьте выбранное место сохранения.':'Файл сохранён в выбранной папке.');}else setMessage('Сохранение отменено.');}
  catch(e){setError(e instanceof Error?e.message:'Не удалось создать копию');}finally{setBusy(false);}
 };
 const inspect=(value=raw)=>{
  setPreview(null);setSaved(false);setError('');setMessage('');
  try{const envelope=parseEncryptedBackup(value);setEncrypted(envelope);setRestoreKey('');if(!envelope)setPreview(parseBackup(value));}catch(e){setError(e instanceof Error?e.message:'Ошибка копии');}
 };
 const selectFile=()=>{const token=++request.current;setError('');void openBackupFile(v=>{if(!alive.current||token!==request.current)return;change('');inspect(v);},e=>{if(alive.current&&token===request.current)setError(e);});};
 const unlock=async()=>{if(!encrypted||busy)return;const token=++request.current;setBusy(true);setError('');setPreview(null);setSaved(false);try{const data=await decryptBackup(encrypted,restoreKey);const verified=parseBackup(data);if(alive.current&&token===request.current){setPreview(verified);setEncrypted(null);setRestoreKey('');}}catch(e){if(alive.current&&token===request.current)setError(e instanceof Error?e.message:'Не удалось открыть копию');}finally{if(alive.current)setBusy(false);}};
 const transfer=async()=>{
  if(!preview||busy)return;setBusy(true);setError('');
  try{await transferBackup(preview);await refresh();change('');setMessage('Данные перенесены в пустое рабочее пространство. Исходный файл сохранён.');}
  catch(e){setError(e instanceof Error?e.message:'Перенос не выполнен');}finally{setBusy(false);}
 };
 const restore=async()=>{
  if(!preview||!saved||busy)return;setBusy(true);setError('');
  try{await restoreBackup(preview);await refresh();change('');setMessage('Данные восстановлены. Проверьте календарь и подопечных.');}
  catch(e){setError(e instanceof Error?e.message:'Восстановление не выполнено');}finally{setBusy(false);}
 };
 const clearArchive=()=>{setArchive(null);setArchiveConfirm('');setArchiveSaved(false);};
 async function archiveAction(work:()=>Promise<void>){
  if(!alive.current||busy||archiveBusy.current||restartRequired)return;
  archiveBusy.current=true;setBusy(true);setError('');setMessage('');
  try{await work();}catch{if(alive.current)setError('Не удалось завершить операцию с большим архивом. Проверьте подключение, ключ и свободное место.');}
  finally{archiveBusy.current=false;if(alive.current)setBusy(false);}
 }
 const generateArchive=()=>archiveAction(async()=>{
  clearArchive();const draft=await prepareArchiveExport();if(alive.current)setArchive(draft);
 });
 const shareArchive=()=>archiveAction(async()=>{
  if(!archive)return;
  const token={aborted:false};archiveCancel.current=token;setArchiveSharing(true);
  try{const shared=await archive.share(archiveConfirm,archiveSaved,token);if(alive.current)setMessage(shared?'Архив передан системному меню. Проверьте выбранное место сохранения.':'Сохранение отменено.');}
  finally{archiveCancel.current=null;if(alive.current){setArchiveSharing(false);clearArchive();}}
 });
 const scheduleRestore=()=>Alert.alert('Запустить обслуживание?','Сохраните отдельную копию текущих данных. После полного перезапуска приложения откроется изолированный режим восстановления.',[{text:'Отмена',style:'cancel'},{text:'Продолжить',onPress:()=>void archiveAction(async()=>{await requestNativeMaintenance();if(alive.current){setRestartRequired(true);clearArchive();setMessage('Запрос сохранён. Полностью закройте приложение и откройте снова.');}})}]);
 const summary=preview?backupSummary(preview):null;
 return <SafeAreaView style={{flex:1,backgroundColor:colors.background}}>
  <View style={{padding:spacing.md,flexDirection:'row',alignItems:'center',gap:4}}><Text variant="h2" style={{flex:1,minWidth:0}}>Резервные копии</Text><HelpButton topic="backup"/><Button title="Назад" size="sm" variant="ghost" disabled={busy} onPress={()=>router.back()}/></View>
  <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}><FormScroll keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:spacing.md,gap:12}}>
   <Text color="secondary">Сохраните рабочие данные локально и перенесите их на другое устройство. Это не автоматическая синхронизация.</Text>
   {nativeArchiveEnabled&&<View style={{padding:12,backgroundColor:colors.surface,borderRadius:12,gap:8}}>
    <Text variant="h4">Большие архивы (тестовый режим)</Text>
    <Text color="warning" variant="caption">Только для тестовой сборки. Используйте синтетические данные.</Text>
    {!archive?<Button title="Создать ключ большого архива" disabled={busy||restartRequired} onPress={()=>void generateArchive()}/>:<>
     <Text variant="label">Сохраните ключ отдельно от файла</Text><NativeText selectable style={{color:colors.textPrimary}}>{archive.recoveryKey}</NativeText>
     <Input label="Подтвердите сохранённый ключ" value={archiveConfirm} onChangeText={setArchiveConfirm} secureTextEntry autoCorrect={false} autoCapitalize="none" disabled={busy}/>
     <TouchableOpacity accessibilityRole="checkbox" accessibilityState={{checked:archiveSaved}} disabled={busy} onPress={()=>setArchiveSaved(v=>!v)}><Text>{archiveSaved?'☑':'☐'} Ключ сохранён отдельно</Text></TouchableOpacity>
     <Button title="Сохранить большой архив" disabled={busy||!archiveSaved||archiveConfirm.trim().toLowerCase()!==archive.recoveryKey} onPress={()=>void shareArchive()}/>
     <Button title="Отмена" variant="ghost" disabled={busy} onPress={clearArchive}/>
    </>}
    {busy&&archiveSharing?<Button title="Запросить отмену" variant="secondary" onPress={()=>{if(archiveCancel.current)archiveCancel.current.aborted=true;}}/>:null}
    <Button title="Восстановить большой архив" variant="secondary" disabled={busy||restartRequired} onPress={scheduleRestore}/>
   </View>}
   <View style={{padding:12,backgroundColor:colors.surface,borderRadius:12,gap:8}}>
    <Text variant="h4">Создать копию</Text>
    <Text variant="bodySmall" color="secondary">Подопечные, календарь, дневник, блоки, списания и история уведомлений. Тема и разрешения устройства не входят в копию.</Text>
    <Text color="secondary" variant="caption">Новые копии защищены AES-256-GCM. Для каждой копии создаётся отдельный ключ. Сохраните его в менеджере паролей отдельно от файла. Без ключа восстановление невозможно.</Text>
    {!generatedKey?<Button title="Создать ключ защищённой копии" loading={busy} onPress={()=>void generate()}/>:<>
     <Text variant="label">Ключ восстановления (не отправляйте вместе с файлом)</Text><NativeText selectable testID="backup-recovery-key" style={{color:colors.textPrimary,fontSize:16,letterSpacing:1}}>{generatedKey}</NativeText>
     <Input label="Вставьте сохранённый ключ" value={keyConfirm} onChangeText={setKeyConfirm} secureTextEntry autoCorrect={false} autoCapitalize="none" disabled={busy}/>
     <TouchableOpacity accessibilityRole="checkbox" accessibilityState={{checked:keySaved}} disabled={busy} onPress={()=>setKeySaved(v=>!v)}><Text>{keySaved?'☑':'☐'} Я сохранил ключ отдельно от копии</Text></TouchableOpacity>
     <Button title={web?'Скачать защищённую копию':'Сохранить защищённую копию'} loading={busy} disabled={!keySaved||keyConfirm.trim().toLowerCase()!==generatedKey} onPress={()=>void exportCopy()}/><Button title="Отмена" variant="ghost" disabled={busy} onPress={clearKey}/>
    </>}
   </View>
   <View style={{padding:12,backgroundColor:colors.surface,borderRadius:12,gap:8}}>
    <Text variant="h4">Восстановить данные</Text>
    <Text color="warning" variant="bodySmall">Восстановление заменяет текущие рабочие данные, а не объединяет их. Сначала сохраните отдельную копию текущих данных.</Text>
    <Button title="Выбрать файл копии" variant="secondary" disabled={busy} onPress={selectFile}/>
    <Text variant="caption" color="secondary">Для старых текстовых копий (необязательно):</Text><TextInput multiline editable={!busy} value={raw} maxLength={MAX_BACKUP_LENGTH} onChangeText={change} placeholder="Или вставьте текст резервной копии" placeholderTextColor={colors.textTertiary} autoCorrect={false} autoCapitalize="none" style={{minHeight:100,maxHeight:160,padding:10,borderWidth:1,borderColor:colors.border,borderRadius:10,color:colors.textPrimary,textAlignVertical:'top'}}/>
    <Button title="Проверить копию" variant="secondary" disabled={busy||!raw.trim()} onPress={()=>inspect()}/>
    {encrypted&&<><Text variant="label">Защищённая копия</Text><Input label="Ключ восстановления" value={restoreKey} onChangeText={setRestoreKey} secureTextEntry autoCorrect={false} autoCapitalize="none" disabled={busy}/><Button title="Расшифровать и проверить" disabled={busy||!restoreKey.trim()} onPress={()=>void unlock()}/></>}
    {summary&&<>
     <Text color="success">Формат проверен</Text>
     <Text>Подопечные: {summary.clients} · События: {summary.events}</Text>
     <Text>Тренировки: {summary.journal} · Блоки: {summary.blocks}</Text>
     <Button title="Перенести в пустое пространство" variant="secondary" disabled={busy} onPress={()=>Alert.alert('Перенести данные?','Используйте только свою копию. Перенос возможен исключительно в пустой аккаунт; исходный файл не изменится.',[{text:'Отмена',style:'cancel'},{text:'Перенести',onPress:()=>void transfer()}])}/>
     <Text variant="caption" color="secondary">Если аккаунт уже содержит данные, безопасный перенос будет отменён. Восстановление с заменой — отдельное действие.</Text>
     <TouchableOpacity accessibilityRole="checkbox" accessibilityState={{checked:saved}} disabled={busy} onPress={()=>setSaved(v=>!v)}><Text>{saved?'☑':'☐'} Я сохранил текущие данные или осознанно заменяю их</Text></TouchableOpacity>
     <Button title="Заменить данные" variant="danger" disabled={!saved||busy} onPress={()=>Alert.alert('Заменить все рабочие данные?','Текущие данные будут заменены содержимым резервной копии. Отмена после сохранения невозможна без другой копии.',[{text:'Отмена',style:'cancel'},{text:'Заменить',style:'destructive',onPress:()=>void restore()}])}/>
    </>}
   </View>
   {message?<Text color="success">{message}</Text>:null}
   {error?<Text color="error">{error}</Text>:null}
  </FormScroll></KeyboardAvoidingView>
 </SafeAreaView>;
}
