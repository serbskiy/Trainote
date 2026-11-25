import React,{useState} from 'react';
import {View,ScrollView,TextInput,Platform,TouchableOpacity} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useRouter} from 'expo-router';
import {useTheme} from '@/hooks/useTheme';
import {useClients} from '@/hooks/useClients';
import {Text} from '@/components/Text';
import {Button} from '@/components/Button';
import {HelpButton} from '@/components/HelpButton';
import {Alert} from '@/utils/platformAlert';
import {exportBackup,restoreBackup} from '@/db/backup';
import {parseBackup,backupSummary,MAX_BACKUP_LENGTH,type Backup} from '@/utils/backup';
import {saveBackupFile,openBackupFile} from '@/utils/backupFiles';
export default function BackupScreen(){
 const {colors,spacing}=useTheme(),router=useRouter(),{refresh}=useClients();
 const [raw,setRaw]=useState(''),[preview,setPreview]=useState<Backup|null>(null),[saved,setSaved]=useState(false);
 const [busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState('');
 const web=Platform.OS==='web';
 const change=(v:string)=>{setRaw(v);setPreview(null);setSaved(false);setError('');setMessage('');};
 const exportCopy=async()=>{
  if(busy)return;setBusy(true);setError('');setMessage('');
  try{const data=await exportBackup();await saveBackupFile(data);setMessage(web?'Файл подготовлен к скачиванию. Проверьте папку загрузок.':'Открыто системное меню. Сохраните или скопируйте текст самостоятельно.');}
  catch(e){setError(e instanceof Error?e.message:'Не удалось создать копию');}finally{setBusy(false);}
 };
 const inspect=(value=raw)=>{
  setPreview(null);setSaved(false);setError('');setMessage('');
  try{setPreview(parseBackup(value));}catch(e){setError(e instanceof Error?e.message:'Ошибка копии');}
 };
 const restore=async()=>{
  if(!preview||!saved||busy)return;setBusy(true);setError('');
  try{await restoreBackup(preview);await refresh();change('');setMessage('Данные восстановлены. Проверьте календарь и подопечных.');}
  catch(e){setError(e instanceof Error?e.message:'Восстановление не выполнено');}finally{setBusy(false);}
 };
 const summary=preview?backupSummary(preview):null;
 return <SafeAreaView style={{flex:1,backgroundColor:colors.background}}>
  <View style={{padding:spacing.md,flexDirection:'row',alignItems:'center',gap:4}}><Text variant="h2" style={{flex:1,minWidth:0}}>Резервные копии</Text><HelpButton topic="backup"/><Button title="Назад" size="sm" variant="ghost" disabled={busy} onPress={()=>router.back()}/></View>
  <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:spacing.md,gap:12}}>
   <Text color="secondary">Сохраните рабочие данные локально и перенесите их на другое устройство. Это не автоматическая синхронизация.</Text>
   <View style={{padding:12,backgroundColor:colors.surface,borderRadius:12,gap:8}}>
    <Text variant="h4">Создать копию</Text>
    <Text variant="bodySmall" color="secondary">Подопечные, календарь, дневник, блоки, списания и история уведомлений. Тема и разрешения устройства не входят в копию.</Text>
    <Text color="warning" variant="caption">Копия не зашифрована и содержит личные данные. Храните её в защищённом месте, не отправляйте посторонним.</Text>
    <Button title={web?'Скачать резервную копию':'Поделиться текстом копии'} loading={busy} onPress={()=>void exportCopy()}/>
   </View>
   <View style={{padding:12,backgroundColor:colors.surface,borderRadius:12,gap:8}}>
    <Text variant="h4">Восстановить данные</Text>
    <Text color="warning" variant="bodySmall">Восстановление заменяет текущие рабочие данные, а не объединяет их. Сначала сохраните отдельную копию текущих данных.</Text>
    {web&&<Button title="Выбрать JSON-файл" variant="secondary" disabled={busy} onPress={()=>openBackupFile(v=>{change(v);inspect(v);},setError)}/>}
    <TextInput multiline editable={!busy} value={raw} maxLength={MAX_BACKUP_LENGTH} onChangeText={change} placeholder="Или вставьте текст резервной копии" placeholderTextColor={colors.textTertiary} autoCorrect={false} autoCapitalize="none" style={{minHeight:100,maxHeight:160,padding:10,borderWidth:1,borderColor:colors.border,borderRadius:10,color:colors.textPrimary,textAlignVertical:'top'}}/>
    <Button title="Проверить копию" variant="secondary" disabled={busy||!raw.trim()} onPress={()=>inspect()}/>
    {summary&&<>
     <Text color="success">Формат проверен</Text>
     <Text>Подопечные: {summary.clients} · События: {summary.events}</Text>
     <Text>Тренировки: {summary.journal} · Блоки: {summary.blocks}</Text>
     <TouchableOpacity accessibilityRole="checkbox" accessibilityState={{checked:saved}} disabled={busy} onPress={()=>setSaved(v=>!v)}><Text>{saved?'☑':'☐'} Я сохранил текущие данные или осознанно заменяю их</Text></TouchableOpacity>
     <Button title="Заменить данные" variant="danger" disabled={!saved||busy} onPress={()=>Alert.alert('Заменить все рабочие данные?','Текущие данные будут заменены содержимым резервной копии. Отмена после сохранения невозможна без другой копии.',[{text:'Отмена',style:'cancel'},{text:'Заменить',style:'destructive',onPress:()=>void restore()}])}/>
    </>}
   </View>
   {message?<Text color="success">{message}</Text>:null}
   {error?<Text color="error">{error}</Text>:null}
  </ScrollView>
 </SafeAreaView>;
}
