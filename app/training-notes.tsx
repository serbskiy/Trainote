import {FormScroll,FormTextInput} from '@/components/FormScroll';
import React,{useState,useCallback,useRef} from 'react';
import {View,TouchableOpacity,KeyboardAvoidingView,Keyboard,Platform,Modal} from 'react-native';
import {Alert} from '@/utils/platformAlert';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useRouter,useFocusEffect,useLocalSearchParams} from 'expo-router';
import {useTheme} from '@/hooks/useTheme';
import {useClients} from '@/hooks/useClients';
import {Text} from '@/components/Text';
import {JournalClientList,ClientFormat} from '@/components/JournalClientList';
import {localDateKey} from '@/utils/calendarDate';
import {Input} from '@/components/Input';
import {matchClientName} from '@/utils/clientMatch';
import {HelpButton} from '@/components/HelpButton';
import {Button} from '@/components/Button';
import {Avatar} from '@/components/Avatar';
import {Badge} from '@/components/Badge';
import {MaterialCommunityIcons} from '@expo/vector-icons';
import {pickImportFile} from '@/utils/importFiles';
import {LOAD_LABELS,loadUnit} from '@/utils/loadUnits';
import {parseTrainingNote,parseExercise,validateNotePreview,type ParsedNote,type NoteExercise,type NoteSession} from '@/utils/trainingNotes';
import {getJournalPage,getJournalSummaries,importTrainingNotes,type JournalSummary,type JournalSession} from '@/db/trainingNotes';
function Exercise({exercise:e}:{exercise:NoteExercise}){
 const {colors}=useTheme();
 return <View style={{gap:5,padding:10,borderRadius:10,backgroundColor:colors.surfaceElevated}}>
  <Text variant="bodySmall" weight="medium">{e.raw}</Text>
  {!e.ambiguous?<Text variant="caption" color="secondary">Единицы: {LOAD_LABELS[loadUnit(e.unit)]}</Text>:null}
  {e.setDetails?.length?<View style={{gap:4}}>{e.setDetails.map((set,i)=><Text key={i} variant="caption" color="secondary">Подход {i+1}: {set.load} × {set.reps}</Text>)}</View>:e.ambiguous?<Text variant="caption" color="warning">Исходная запись сохранится без числовой интерпретации</Text>:<Text variant="caption" color="secondary">Нагрузка: {e.load} · Подходы: {e.sets} · Повторы: {e.reps}</Text>}
 </View>;
}
export default function TrainingNotes(){
 const {colors,spacing}=useTheme(),router=useRouter(),{clients,archivedClients,refresh:refreshClients,loading:clientsLoading,error:clientsError}=useClients();
 const params=useLocalSearchParams<{mode?:string;clientId?:string}>();
 const [mode,setMode]=useState<'import'|'history'>(params.mode==='import'?'import':'history'),[source,setSource]=useState(''),[selected,setSelected]=useState(params.clientId??'');
 const [scope,setScope]=useState(params.clientId??'');
 const [confirmed,setConfirmed]=useState(true),[preview,setPreview]=useState<ParsedNote|null>(null);
 const [editPreview,setEditPreview]=useState<number|null>(null);
 const [newClientModal,setNewClientModal]=useState(false);
 const [createNew,setCreateNew]=useState(false),[newName,setNewName]=useState(''),[newFormat,setNewFormat]=useState<'online'|'offline'|''>('');
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[result,setResult]=useState('');
 const [summaries,setSummaries]=useState<JournalSummary[]>([]),[loadedScope,setLoadedScope]=useState<string|null>(null);
 const pageRequest=useRef(0);
 const [retry,setRetry]=useState(0);
 const [page,setPage]=useState(0),[hasMore,setHasMore]=useState(false),[pageBusy,setPageBusy]=useState(false);
 const [history,setHistory]=useState<JournalSession[]>([]),[historyError,setHistoryError]=useState('');
 useFocusEffect(useCallback(()=>{let active=true;pageRequest.current++;setPageBusy(false);setLoadedScope(null);const load=async()=>{try{if(scope){const h=await getJournalPage(scope);if(active){setHistory(h.sessions);setHasMore(h.hasMore);setPage(0);}}else{const h=await getJournalSummaries();if(active)setSummaries(h);}if(active){setHistoryError('');setLoadedScope(scope);}}catch{if(active){setHistoryError('Не удалось загрузить историю');setLoadedScope(scope);}}};void load();return()=>{active=false;pageRequest.current++;};},[scope,retry]));
 const loadPage=async(next:number)=>{if(!scope||next<0||pageBusy||busy||loadedScope!==scope)return;const request=++pageRequest.current;setPageBusy(true);setHistoryError('');try{const h=await getJournalPage(scope,next);if(request!==pageRequest.current)return;if(!h.sessions.length&&next>0){setHasMore(false);return;}setHistory(h.sessions);setHasMore(h.hasMore);setPage(next);}catch{if(request===pageRequest.current)setHistoryError('Не удалось загрузить страницу');}finally{if(request===pageRequest.current)setPageBusy(false);}};
 const selectFile=async()=>{if(busy)return;Keyboard.dismiss();setBusy(true);try{const file=await pickImportFile('note');if(!file)return;setSource(file.text);setPreview(null);setEditPreview(null);setSelected(scope);setCreateNew(false);setNewClientModal(false);setError('');setResult('Загружен файл: '+file.name+'. Распознайте заметку перед сохранением.');}catch(e){setError(e instanceof Error?e.message:'Не удалось прочитать файл');}finally{setBusy(false);}};
 const inspect=()=>{if(clientsLoading||clientsError)return;setEditPreview(null);Keyboard.dismiss();setError('');setResult('');try{const parsed=parseTrainingNote(source,confirmed);setPreview(parsed);setCreateNew(false);setNewName(parsed.clientHint);setNewFormat('');const matches=matchClientName(parsed.clientHint,[...clients,...archivedClients]);setSelected(scope?scope:matches.length===1&&!matches[0].archived?matches[0].id:'');setNewClientModal(!scope&&!clientsLoading&&!!parsed.clientHint&&!matches.length&&!parsed.errors.length);if(scope&&parsed.clientHint&&!matches.some(c=>c.id===scope)){setError('Имя в заметке не совпадает с выбранным подопечным. Проверьте текст.');setPreview(null);}}catch(e){setPreview(null);setError(e instanceof Error?e.message:'Ошибка разбора');}};
 const save=async()=>{
  if(!preview||preview.errors.length||validateNotePreview(preview.sessions).length||(!selected&&!createNew)||busy||pageBusy)return;
  setBusy(true);setError('');
  try{const r=await importTrainingNotes(selected,preview.sessions,createNew?newName:undefined,createNew&&newFormat?newFormat:undefined);if(createNew)await refreshClients();setCreateNew(false);setScope(r.clientId);setSelected(r.clientId);setResult('Добавлено тренировок: '+r.inserted+'. Пропущено дублей: '+r.duplicates);setPreview(null);setSource('');setMode('history');setLoadedScope(null);setRetry(n=>n+1);}
  catch(e){setError(e instanceof Error?e.message:'Ошибка сохранения');}finally{setBusy(false);}
 };
 const changeSession=(index:number,fn:(s:NoteSession)=>NoteSession)=>setPreview(old=>old?{...old,sessions:old.sessions.map((s,i)=>i===index?fn(s):s)}:null);
 const previewIssues=preview?validateNotePreview(preview.sessions):[];
 const choose=(id:string)=>{setSelected(id);setCreateNew(false);};
 const chip=(label:string,active:boolean,onPress:()=>void,key=label)=><TouchableOpacity key={key} disabled={busy||pageBusy} accessibilityRole="button" accessibilityState={{selected:active}} onPress={onPress} style={{padding:10,borderRadius:10,backgroundColor:active?colors.accent:colors.surface}}><Text variant="bodySmall" color={active?'inverse':'primary'}>{label}</Text></TouchableOpacity>;
 const client=clients.find(c=>c.id===selected);
 const matches=preview?matchClientName(preview.clientHint,[...clients,...archivedClients]):[];
 const nameConflict=matchClientName(newName,[...clients,...archivedClients]).length>0;
 const person=[...clients,...archivedClients].find(c=>c.id===scope);
 const scopedHistory=(loadedScope===scope?history:[]).filter(s=>s.clientId===scope);
 const canSave=!clientsLoading&&!clientsError&&(createNew?!!newName.trim()&&!nameConflict&&!!newFormat:!!client);
 return <SafeAreaView style={{flex:1,backgroundColor:colors.background}}>
  <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}>
   <View style={{paddingHorizontal:spacing.md,paddingVertical:8,flexDirection:'row',alignItems:'center',gap:8,backgroundColor:colors.surface,borderBottomWidth:1,borderBottomColor:colors.border}}><TouchableOpacity accessibilityRole="button" accessibilityLabel="Назад" disabled={busy} onPress={()=>router.canGoBack()?router.back():router.replace('/(tabs)/progress')} style={{width:44,height:44,alignItems:'center',justifyContent:'center'}}><MaterialCommunityIcons name="chevron-left" size={28} color={colors.textPrimary}/></TouchableOpacity><Text variant="h4" style={{flex:1,minWidth:0}}>Тренировочный дневник</Text><HelpButton topic="notes"/></View>
   <FormScroll keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:spacing.md,gap:spacing.md}}>
    {person?<><Button title="← Все подопечные" variant="ghost" disabled={busy||pageBusy} onPress={()=>{setScope('');setSelected('');setPreview(null);setMode('history');}}/><View style={{flexDirection:'row',alignItems:'center',gap:12,padding:14,borderRadius:16,backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border}}><Avatar name={person.name} color={person.avatarColor} size="lg"/><View style={{flex:1,minWidth:0,gap:4}}><Text variant="h3">{person.name}</Text><ClientFormat client={person}/>{person.archived?<Badge>Архив</Badge>:null}</View></View></>:null}
    <View style={{flexDirection:'row',gap:3,padding:3,borderRadius:12,backgroundColor:colors.surfaceElevated}}>{([['history','История'],['import','Импорт заметки']] as const).map(([key,label])=><TouchableOpacity key={key} accessibilityRole="button" accessibilityState={{selected:mode===key}} disabled={busy} onPress={()=>{Keyboard.dismiss();setMode(key);}} style={{flex:1,minHeight:44,borderRadius:9,alignItems:'center',justifyContent:'center',backgroundColor:mode===key?colors.accent:'transparent'}}><Text variant="bodySmall" weight="medium" color={mode===key?'inverse':'secondary'}>{label}</Text></TouchableOpacity>)}</View>
    {result?<Text color="success">{result}</Text>:null}
    {mode==='import'?<>
     <Text color="secondary">Вставьте историю одного подопечного. Заголовки тренировок должны содержать даты. Остальные строки сохраняются как исходные записи.</Text>
     <Button title="Выбрать TXT / MD" variant="secondary" disabled={busy} onPress={()=>void selectFile()}/>
     <Button title="+ Заголовок сегодняшней тренировки" variant="secondary" disabled={busy} onPress={()=>{const [y,m,d]=localDateKey(new Date()).split('-');setSource(v=>'Тренировка '+d+'.'+m+'.'+y+':\n'+v);setPreview(null);}}/>
     <FormTextInput multiline accessibilityLabel="Исходная заметка" editable={!busy} value={source} onChangeText={v=>{setSource(v);setPreview(null);setEditPreview(null);setSelected(scope);setCreateNew(false);setNewClientModal(false);setResult('');}} placeholder={'Имя клиента:\nФулл-бади 25.11.26:\nЖим 10*4*12'} placeholderTextColor={colors.textTertiary} autoCorrect={false} style={{minHeight:180,maxHeight:260,textAlignVertical:'top',padding:12,borderRadius:12,borderWidth:1,borderColor:colors.border,backgroundColor:colors.surface,color:colors.textPrimary}}/>
     <TouchableOpacity disabled={busy} accessibilityRole="checkbox" accessibilityState={{checked:confirmed}} onPress={()=>{setConfirmed(v=>!v);setPreview(null);}} style={{padding:12,borderRadius:12,backgroundColor:colors.surface,gap:4}}><Text>{confirmed?'☑':'☐'} Три числа означают нагрузку × подходы × повторения</Text><Text variant="caption" color="secondary">По умолчанию распознаём три числа в этом порядке. Снимите отметку, если порядок другой. Два числа и текстовые нагрузки остаются исходным текстом. Кг и фунты распознаются при явной записи. Противовес и другие единицы укажите в редакторе тренировки.</Text></TouchableOpacity>
     {clientsError?<Text color="error">Не удалось загрузить список подопечных. Вернитесь к списку и повторите загрузку.</Text>:null}
     <Button testID="inspect-training-note" title="Распознать заметку" disabled={busy||clientsLoading||!!clientsError} onPress={inspect}/>
     {preview&&<>
      <Text variant="h4">Результат распознавания</Text>
      {preview.clientHint?<Text color="secondary">Имя в заметке: {preview.clientHint}</Text>:null}
      <Text variant="label">{person?'Импорт в дневник: '+person.name:'Привязать к подопечному'}</Text>
      {clientsLoading?<Text color="secondary">Загрузка…</Text>:<>
       {preview.clientHint&&!matches.length?<Text color="accent">Найдено новое имя: {preview.clientHint}. Это новый подопечный?</Text>:matches.length>1?<Text color="warning">Есть несколько совпадений. Выберите нужную карточку.</Text>:matches.some(c=>c.archived)?<Text color="warning">Найдена архивная карточка. При необходимости восстановите её в разделе «Подопечные».</Text>:null}
       {!person?<><View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{clients.map(c=>chip(c.name,selected===c.id,()=>choose(c.id),c.id))}</View>
       <Button title={createNew?'Отменить создание':'Добавить нового подопечного'} size="sm" variant="secondary" disabled={busy} onPress={()=>{if(createNew){setCreateNew(false);return;}Keyboard.dismiss();setNewClientModal(true);}}/>
       {createNew&&<Text color="success">Будет создан подопечный: {newName} · {newFormat==='online'?'Онлайн':'Офлайн'}</Text>}
      </>:null}
      </>}
      {preview.errors.map((e,i)=><Text key={i} color="error">{e}</Text>)}
      {preview.sessions.map((s,i)=><View key={i} style={{backgroundColor:colors.surface,padding:14,borderRadius:16,borderWidth:1,borderColor:colors.border,gap:10}}>
       <Text weight="semibold">{s.date} · {s.title}</Text>
       {editPreview===i?<><Input label="Дата тренировки" value={s.date} disabled={busy} onChangeText={date=>changeSession(i,x=>({...x,date}))}/><Input label="Название тренировки" value={s.title} disabled={busy} onChangeText={title=>changeSession(i,x=>({...x,title}))}/>
       {s.exercises.map((e,j)=><View key={j} style={{gap:4}}><Input label={'Запись упражнения '+(j+1)} value={e.raw} disabled={busy} onChangeText={v=>changeSession(i,x=>({...x,exercises:x.exercises.map((item,k)=>k===j?parseExercise(v,confirmed):item)}))}/><Exercise exercise={e}/><Button title="Убрать строку" size="sm" variant="ghost" disabled={busy||s.exercises.length<=1} onPress={()=>changeSession(i,x=>({...x,exercises:x.exercises.filter((_,k)=>k!==j)}))}/></View>)}
       <Button title="+ Строка упражнения" size="sm" variant="secondary" disabled={busy||s.exercises.length>=100} onPress={()=>changeSession(i,x=>({...x,exercises:[...x.exercises,parseExercise('',confirmed)]}))}/>
       <Button title="Готово" size="sm" disabled={busy} onPress={()=>{Keyboard.dismiss();setEditPreview(null);}}/></>:<>{s.exercises.map((e,j)=><Exercise key={j} exercise={e}/>)}<Button title="Исправить распознавание" variant="secondary" size="sm" disabled={busy||!!preview.errors.length} onPress={()=>setEditPreview(i)}/></>}
      </View>)}
      {previewIssues.map((issue,i)=><Text key={'preview-'+i} color="error">{issue}</Text>)}
      <Button title="Сохранить в историю" loading={busy} disabled={!canSave||!!preview.errors.length||!!previewIssues.length||editPreview!==null||!preview.sessions.length} onPress={()=>Alert.alert('Импортировать тренировки?',(createNew?'Создать карточку «'+newName.trim()+'» и добавить ': (client?.name??'')+' · ')+preview.sessions.length+' тренировок. Неоднозначные записи сохранятся как текст.',[{text:'Отмена',style:'cancel'},{text:'Импортировать',onPress:()=>void save()}])}/>
     </>}
    </>:<>
     {!person?<><JournalClientList clients={[...clients,...archivedClients]} summaries={summaries} summaryState={loadedScope!==scope?'loading':historyError?'error':'ready'} onChoose={id=>{setScope(id);setSelected(id);}}/>{clientsError||historyError?<><Text color="error">{clientsError?'Не удалось загрузить подопечных':historyError}</Text><Button title="Повторить загрузку" variant="secondary" onPress={()=>{void refreshClients();setRetry(n=>n+1);}}/></>:null}</>:<>
     {!person.archived?<><Button testID="journal-record-workout" title="+ Записать тренировку" onPress={()=>router.push({pathname:'/journal-edit',params:{clientId:person.id}})}/><Button title="Шаблоны тренировок" variant="secondary" onPress={()=>router.push({pathname:'/workout-templates',params:{clientId:person.id}})}/><Button title="Вставить заметку" variant="secondary" onPress={()=>setMode('import')}/></>:null}
     {loadedScope!==scope?<Text color="secondary">Загрузка истории…</Text>:historyError?<Text color="error">{historyError}</Text>:scopedHistory.length===0?<Text color="secondary">История пока пуста</Text>:scopedHistory.map(s=><View key={s.id} style={{padding:14,backgroundColor:colors.surface,borderRadius:16,borderWidth:1,borderColor:colors.border,gap:10}}><View style={{flexDirection:'row',alignItems:'center',gap:8}}><View style={{flex:1,minWidth:0,gap:4}}><Text variant="caption" color="accent">{s.date}</Text><Text variant="h4">{s.title}</Text></View><Badge>{s.exercises.length} упр.</Badge></View>{s.exercises.map((e,j)=><Exercise key={j} exercise={e}/>)}<Button size="sm" variant="secondary" title="Редактировать" onPress={()=>router.push({pathname:'/journal-edit',params:{id:s.id}})}/>{!person.archived?<Button size="sm" variant="ghost" title="Повторить тренировку" onPress={()=>router.push({pathname:'/journal-edit',params:{clientId:person.id,copyFrom:s.id}})}/>:null}</View>)}
     {loadedScope===scope&&!historyError&&scopedHistory.length>0?<View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8}}><Button title="← Новее" size="sm" variant="secondary" disabled={page===0||pageBusy||busy} onPress={()=>void loadPage(page-1)}/><Text variant="caption">Страница {page+1}</Text><Button title="Старее →" size="sm" variant="secondary" disabled={!hasMore||pageBusy||busy} onPress={()=>void loadPage(page+1)}/></View>:null}
     {historyError&&loadedScope===scope?<Button title="Повторить загрузку" variant="secondary" disabled={pageBusy} onPress={()=>void loadPage(page)}/>:null}
     </>}
    </>}
    {error?<Text color="error">{error}</Text>:null}
   </FormScroll>
  </KeyboardAvoidingView>
  <Modal visible={newClientModal} transparent animationType="fade" onRequestClose={()=>setNewClientModal(false)}>
   <KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':undefined} style={{flex:1,justifyContent:'center',padding:20,backgroundColor:'rgba(0,0,0,0.55)'}}>
    <View accessibilityViewIsModal style={{width:'100%',maxWidth:480,alignSelf:'center',backgroundColor:colors.surface,borderRadius:20,padding:20,gap:12}}>
     <Text variant="h3">Новый подопечный</Text>
     <Text color="secondary">Создать карточку для импортируемых тренировок? Данные сохранятся только после подтверждения импорта.</Text>
     <Input label="Имя нового подопечного" value={newName} onChangeText={setNewName}/>
     <Text variant="label">Формат занятий</Text>
     <View style={{flexDirection:'row',gap:8}}>{chip('Онлайн',newFormat==='online',()=>setNewFormat('online'))}{chip('Офлайн',newFormat==='offline',()=>setNewFormat('offline'))}</View>
     {nameConflict?<Text color="warning">Такое имя уже есть. Выберите существующую карточку или уточните имя.</Text>:null}
     <Button title="Подтвердить создание" disabled={!newName.trim()||nameConflict||!newFormat} onPress={()=>{Keyboard.dismiss();setCreateNew(true);setSelected('');setNewClientModal(false);}}/>
     <Button title="Выбрать существующего" variant="secondary" onPress={()=>{Keyboard.dismiss();setCreateNew(false);setNewClientModal(false);}}/>
    </View>
   </KeyboardAvoidingView>
  </Modal>
 </SafeAreaView>;
}
