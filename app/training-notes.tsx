import React,{useState,useCallback} from 'react';
import {View,ScrollView,TextInput,TouchableOpacity,KeyboardAvoidingView,Keyboard,Platform} from 'react-native';
import {Alert} from '@/utils/platformAlert';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useRouter,useFocusEffect,useLocalSearchParams} from 'expo-router';
import {useTheme} from '@/hooks/useTheme';
import {useClients} from '@/hooks/useClients';
import {Text} from '@/components/Text';
import {HelpButton} from '@/components/HelpButton';
import {Button} from '@/components/Button';
import {parseTrainingNote,type ParsedNote,type NoteExercise} from '@/utils/trainingNotes';
import {getJournal,importTrainingNotes,type JournalSession} from '@/db/trainingNotes';
function Exercise({exercise:e}:{exercise:NoteExercise}){
 return <View style={{gap:3}}>
  <Text variant="bodySmall">{e.raw}</Text>
  {e.ambiguous?<Text variant="caption" color="warning">Исходная запись сохранится без числовой интерпретации</Text>:<Text variant="caption" color="secondary">Нагрузка: {e.load} · Подходы: {e.sets} · Повторы: {e.reps}</Text>}
 </View>;
}
export default function TrainingNotes(){
 const {colors,spacing}=useTheme(),router=useRouter(),{clients,loading:clientsLoading}=useClients();
 const params=useLocalSearchParams<{mode?:string}>();
 const [mode,setMode]=useState<'import'|'history'>(params.mode==='import'?'import':'history'),[source,setSource]=useState(''),[selected,setSelected]=useState('');
 const [confirmed,setConfirmed]=useState(false),[preview,setPreview]=useState<ParsedNote|null>(null);
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[result,setResult]=useState('');
 const [history,setHistory]=useState<JournalSession[]>([]),[historyError,setHistoryError]=useState('');
 const refresh=useCallback(async()=>{try{setHistory(await getJournal());setHistoryError('');}catch{setHistoryError('Не удалось загрузить историю');}},[]);
 useFocusEffect(useCallback(()=>{void refresh();},[refresh]));
 const inspect=()=>{Keyboard.dismiss();setError('');setResult('');try{setPreview(parseTrainingNote(source,confirmed));}catch(e){setPreview(null);setError(e instanceof Error?e.message:'Ошибка разбора');}};
 const save=async()=>{
  if(!preview||preview.errors.length||!selected||busy)return;
  setBusy(true);setError('');
  try{const r=await importTrainingNotes(selected,preview.sessions);setResult('Добавлено тренировок: '+r.inserted+'. Пропущено дублей: '+r.duplicates);setPreview(null);setSource('');await refresh();setMode('history');}
  catch(e){setError(e instanceof Error?e.message:'Ошибка сохранения');}finally{setBusy(false);}
 };
 const choose=(id:string)=>setSelected(id);
 const chip=(label:string,active:boolean,onPress:()=>void,key=label)=><TouchableOpacity key={key} disabled={busy} accessibilityRole="button" accessibilityState={{selected:active}} onPress={onPress} style={{padding:10,borderRadius:10,backgroundColor:active?colors.accent:colors.surface}}><Text variant="bodySmall" color={active?'inverse':'primary'}>{label}</Text></TouchableOpacity>;
 const client=clients.find(c=>c.id===selected);
 return <SafeAreaView style={{flex:1,backgroundColor:colors.background}}>
  <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}>
   <View style={{padding:spacing.md,flexDirection:'row',alignItems:'center',gap:8}}><Text variant="h2" style={{flex:1,minWidth:0}}>Тренировочный дневник</Text><HelpButton topic="notes"/><Button title="Назад" size="sm" variant="ghost" disabled={busy} onPress={()=>router.back()}/></View>
   <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:spacing.md,gap:spacing.md}}>
    <View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{chip('Импорт заметки',mode==='import',()=>{Keyboard.dismiss();setMode('import');})}{chip('История',mode==='history',()=>{Keyboard.dismiss();setMode('history');})}</View>
    {result?<Text color="success">{result}</Text>:null}
    {mode==='import'?<>
     <Text color="secondary">Вставьте историю одного подопечного. Заголовки тренировок должны содержать даты. Остальные строки сохраняются как исходные записи.</Text>
     <TextInput multiline editable={!busy} value={source} onChangeText={v=>{setSource(v);setPreview(null);setResult('');}} placeholder={'Имя клиента:\nФулл-бади 25.11.26:\nЖим 10*4*12'} placeholderTextColor={colors.textTertiary} autoCorrect={false} style={{minHeight:180,maxHeight:260,textAlignVertical:'top',padding:12,borderRadius:12,borderWidth:1,borderColor:colors.border,backgroundColor:colors.surface,color:colors.textPrimary}}/>
     <TouchableOpacity disabled={busy} accessibilityRole="checkbox" accessibilityState={{checked:confirmed}} onPress={()=>{setConfirmed(v=>!v);setPreview(null);}} style={{padding:12,borderRadius:12,backgroundColor:colors.surface,gap:4}}><Text>{confirmed?'☑':'☐'} Три числа означают нагрузку × подходы × повторения</Text><Text variant="caption" color="secondary">Отмечайте только если уверены. Два числа и текстовые нагрузки остаются исходным текстом. Единицы и противовес не определяются автоматически.</Text></TouchableOpacity>
     <Button title="Распознать заметку" disabled={busy} onPress={inspect}/>
     {preview&&<>
      <Text variant="h4">Результат распознавания</Text>
      {preview.clientHint?<Text color="secondary">Имя в заметке: {preview.clientHint}</Text>:null}
      <Text variant="label">Привязать к подопечному</Text>
      {clientsLoading?<Text color="secondary">Загрузка…</Text>:clients.length===0?<Text color="warning">Сначала создайте карточку в разделе «Подопечные».</Text>:<View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{clients.map(c=>chip(c.name,selected===c.id,()=>choose(c.id),c.id))}</View>}
      {preview.errors.map((e,i)=><Text key={i} color="error">{e}</Text>)}
      {preview.sessions.map((s,i)=><View key={i} style={{backgroundColor:colors.surface,padding:12,borderRadius:12,gap:10}}><Text weight="semibold">{s.date} · {s.title}</Text>{s.exercises.map((e,j)=><Exercise key={j} exercise={e}/>)}</View>)}
      <Button title="Сохранить в историю" loading={busy} disabled={!client||!!preview.errors.length||!preview.sessions.length} onPress={()=>Alert.alert('Импортировать тренировки?',(client?.name??'')+' · '+preview.sessions.length+' тренировок. Неоднозначные записи сохранятся как текст.',[{text:'Отмена',style:'cancel'},{text:'Импортировать',onPress:()=>void save()}])}/>
     </>}
    </>:<>
     <Button title="+ Записать тренировку" onPress={()=>router.push('/journal-edit')}/>
     {historyError?<Text color="error">{historyError}</Text>:history.length===0?<Text color="secondary">История пока пуста</Text>:history.map(s=><View key={s.id} style={{padding:12,backgroundColor:colors.surface,borderRadius:12,gap:10}}><Text variant="label" color="accent">{s.clientName}</Text><Text weight="semibold">{s.date} · {s.title}</Text>{s.exercises.map((e,j)=><Exercise key={j} exercise={e}/>)}<Button size="sm" variant="secondary" title="Редактировать" onPress={()=>router.push({pathname:'/journal-edit',params:{id:s.id}})}/></View>)}
    </>}
    {error?<Text color="error">{error}</Text>:null}
   </ScrollView>
  </KeyboardAvoidingView>
 </SafeAreaView>;
}
