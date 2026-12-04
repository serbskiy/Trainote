import {pilotAction} from '@/utils/pilotLog';
import {FormScroll,useErrorScroll} from '@/components/FormScroll';
import React,{useEffect,useState,useRef} from 'react';
import {View,TouchableOpacity,KeyboardAvoidingView,Platform} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useLocalSearchParams,useRouter} from 'expo-router';
import {useTheme} from '@/hooks/useTheme';
import {useClients} from '@/hooks/useClients';
import {Text} from '@/components/Text';
import {Button} from '@/components/Button';
import {Input} from '@/components/Input';
import {DateField} from '@/components/ScheduleFields';
import {Avatar} from '@/components/Avatar';
import {MaterialCommunityIcons} from '@expo/vector-icons';
import {RestTimer} from '@/components/RestTimer';
import {HelpButton} from '@/components/HelpButton';
import {searchExercises} from '@/utils/exerciseSearch';
import {getCustomExercises} from '@/db/customExercises';
import type {CatalogExercise} from '@/data/exerciseCatalog';
import {ExercisePicker} from '@/components/ExercisePicker';
import {Alert} from '@/utils/platformAlert';
import {localDateKey} from '@/utils/calendarDate';
import {LOAD_UNITS,LOAD_LABELS,loadUnit,type LoadUnit} from '@/utils/loadUnits';
import {exerciseInput,makeSession,expandSets,copySessionDraft,MAX_INDIVIDUAL_SETS,type ExerciseInput,type SetInput} from '@/utils/journalEntry';
import {getWorkoutTemplates,saveWorkoutTemplate,type WorkoutTemplate} from '@/db/workoutTemplates';
import {rowsFromTemplate,templateVisibleTo} from '@/utils/workoutTemplates';
import {readJournalDraft,writeJournalDraft,readSessionDraft,writeSessionDraft,removeSessionDraft,readInboxDraft,writeInboxDraft,commitAfterDraftWrites} from '@/db/journalDrafts';
import {draftWriteGate} from '@/db/draftWriteGate';
import type {DraftKey} from '@/db/draftCommit';
import {hasDraftContent,type JournalDraft} from '@/utils/journalDraft';
import {getJournal,importTrainingNotes,updateJournal,deleteJournal} from '@/db/trainingNotes';
export default function JournalEdit(){
 const {colors,spacing}=useTheme(),router=useRouter(),{id,catalog,clientId:initialClient,copyFrom}=useLocalSearchParams<{id?:string;catalog?:string;clientId?:string;copyFrom?:string}>(),{clients,archivedClients}=useClients();
 const [clientId,setClientId]=useState(initialClient??''),[date,setDate]=useState(localDateKey(new Date())),[title,setTitle]=useState('Тренировка');
 const {scroll,anchor,reveal}=useErrorScroll();
 const [draftGeneration]=useState(()=>draftWriteGate.generation());
 const [clientQuery,setClientQuery]=useState('');
 const [custom,setCustom]=useState<CatalogExercise[]>([]),[catalogError,setCatalogError]=useState('');
 useEffect(()=>{let active=true;void getCustomExercises().then(v=>{if(active)setCustom(v);},()=>{if(active)setCatalogError('Не удалось загрузить собственные упражнения');});return()=>{active=false;};},[]);
 const [suggest,setSuggest]=useState<number|null>(null);
 const [picker,setPicker]=useState<number|null>(catalog==='1'?0:null);
 const [rows,setRows]=useState<ExerciseInput[]>([exerciseInput()]),[loading,setLoading]=useState(!!id||!!copyFrom),[loadFailed,setLoadFailed]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const sessionKey=id??copyFrom,sessionMode=id?'edit':'copy';
 const original=useRef<{clientId:string;draft:JournalDraft}|null>(null);
 const [sessionRestored,setSessionRestored]=useState(false);
 useEffect(()=>{
  if(!id&&!copyFrom)return;
  let active=true;
  void getJournal({sessionId:id??copyFrom}).then(async all=>{
   if(!active)return;const s=all.find(x=>x.id===(id??copyFrom));if(!s)throw Error('Тренировка не найдена');
   if(copyFrom&&!id&&(!initialClient||s.clientId!==initialClient))throw Error('Нельзя копировать тренировку другого подопечного');
   const baseline={clientId:s.clientId,draft:copyFrom&&!id?{date:localDateKey(new Date()),...copySessionDraft(s)}:{date:s.date,title:s.title,rows:s.exercises.map(exerciseInput)}};
   const stored=await readSessionDraft(s.id,id?'edit':'copy');if(!active)return;
   original.current=baseline;
   const chosen=stored&&(!copyFrom||id||stored.clientId===initialClient)?stored:baseline;
   setClientId(chosen.clientId);setDate(chosen.draft.date);setTitle(chosen.draft.title);setRows(chosen.draft.rows);setSessionRestored(chosen!==baseline);
  }).catch(e=>{if(active){setLoadFailed(true);setError(e instanceof Error?e.message:'Ошибка загрузки');}}).finally(()=>{if(active)setLoading(false);});
  return()=>{active=false;};
 },[id,copyFrom,initialClient]);
 const draftClient=!id&&!copyFrom?initialClient:undefined;
 const inbox=!sessionKey&&!draftClient;
 const [draftReady,setDraftReady]=useState(!draftClient&&!inbox),[draftError,setDraftError]=useState(''),[draftRestored,setDraftRestored]=useState(false);
 const savedDraft=useRef(false);
 const [persistedDraft,setPersistedDraft]=useState('');
 const draftSignature=JSON.stringify({clientId,date,title,rows});
 const leave=()=>router.canGoBack()?router.back():router.replace(clientId?{pathname:'/training-notes',params:{clientId}}:'/home');
 useEffect(()=>{
  if(!draftClient&&!inbox)return;
  let active=true;
  const load=async()=>{try{
   const stored=inbox?await readInboxDraft():{clientId:draftClient!,draft:await readJournalDraft(draftClient!)};
   if(!active)return;
   if(stored?.draft){setClientId(stored.clientId);setDate(stored.draft.date);setTitle(stored.draft.title);setRows(stored.draft.rows);setDraftRestored(true);}
   setDraftReady(true);
  }catch{if(active)setDraftError('Не удалось прочитать черновик. Вернитесь и повторите попытку.');}};
  void load();return()=>{active=false;};
 },[draftClient,inbox]);
 useEffect(()=>{
  if((!draftClient&&!inbox)||!draftReady||busy||savedDraft.current)return;
  const draft={date,title,rows};
  void (inbox?writeInboxDraft(clientId,draft,draftGeneration):writeJournalDraft(draftClient!,draft,draftGeneration)).then(()=>{setDraftError('');setPersistedDraft(draftSignature);},e=>setDraftError(draftWriteGate.generation()!==draftGeneration?(e instanceof Error?e.message:'Откройте редактор заново'):'Не удалось сохранить черновик. Не закрывайте редактор до сохранения тренировки.'));
 },[draftClient,inbox,draftReady,busy,clientId,date,title,rows,draftSignature,draftGeneration]);
 useEffect(()=>{
  if(!sessionKey||loading||loadFailed||busy||savedDraft.current||!original.current||!clientId)return;
  const draft={date,title,rows};
  const unchanged=JSON.stringify({clientId,draft})===JSON.stringify(original.current);
  void (unchanged?removeSessionDraft(sessionKey,sessionMode,draftGeneration):writeSessionDraft(sessionKey,sessionMode,clientId,draft,draftGeneration)).catch(e=>setDraftError(draftWriteGate.generation()!==draftGeneration?(e instanceof Error?e.message:'Откройте редактор заново'):'Не удалось сохранить черновик изменений. Не закрывайте редактор до сохранения тренировки.'));
 },[sessionKey,sessionMode,loading,loadFailed,busy,clientId,date,title,rows,draftGeneration]);
 const discardSession=()=>Alert.alert('Сбросить черновик?','Вернутся исходные данные тренировки.',[{text:'Отмена',style:'cancel'},{text:'Сбросить',style:'destructive',onPress:()=>{const b=original.current;if(!b)return;setClientId(b.clientId);setDate(b.draft.date);setTitle(b.draft.title);setRows(b.draft.rows);setSessionRestored(false);setDraftError('');}}]);
 const discardDraft=()=>Alert.alert('Удалить черновик?','Незаписанные упражнения будут очищены.',[{text:'Отмена',style:'cancel'},{text:'Удалить',style:'destructive',onPress:()=>{if(inbox)setClientId('');setTitle('Тренировка');setDate(localDateKey(new Date()));setRows([exerciseInput()]);setDraftRestored(false);setDraftError('');}}]);
 const [templates,setTemplates]=useState<{scope:string;rows:WorkoutTemplate[];error:string}|null>(null),[templatesOpen,setTemplatesOpen]=useState(false),[templatesError,setTemplatesError]=useState('');
 const [templateName,setTemplateName]=useState(''),[templateBusy,setTemplateBusy]=useState(false),[templateRevision,setTemplateRevision]=useState(0);
 useEffect(()=>{if(!templatesOpen||!clientId)return;let active=true;void getWorkoutTemplates(clientId).then(rows=>{if(active)setTemplates({scope:clientId,rows,error:''});},e=>{if(active)setTemplates({scope:clientId,rows:[],error:e instanceof Error?e.message:'Не удалось загрузить шаблоны'});});return()=>{active=false;};},[clientId,templatesOpen,templateRevision]);
 const scopedTemplates=templates?.scope===clientId?templates:null;
 const applyTemplate=(t:WorkoutTemplate)=>{if(!clientId||!templateVisibleTo(t,clientId))return;Alert.alert('Применить шаблон?','Упражнения текущего черновика будут заменены. Веса нужно указать для выбранного подопечного.',[{text:'Отмена',style:'cancel'},{text:'Применить',onPress:()=>{setRows(rowsFromTemplate(t.rows));setTitle(t.name);setPicker(null);setSuggest(null);setTemplatesOpen(false);}}]);};
 const saveTemplate=async()=>{if(templateBusy||!clients.some(c=>c.id===clientId))return;setTemplateBusy(true);setTemplatesError('');try{await saveWorkoutTemplate(clientId,templateName,rows,undefined,draftGeneration);setTemplateName('');setTemplateRevision(n=>n+1);}catch(e){setTemplatesError(e instanceof Error?e.message:'Не удалось сохранить шаблон');}finally{setTemplateBusy(false);}};
 const chooseClient=(next:string)=>{
  if(clientId===next)return;
  if(clientId&&inbox&&hasDraftContent({date,title,rows})){
   Alert.alert('Сменить подопечного?','Упражнения и введённые веса останутся в черновике. Убедитесь, что они относятся к выбранному подопечному.',[{text:'Отмена',style:'cancel'},{text:'Сменить',onPress:()=>setClientId(next)}]);
  }else setClientId(next);
 };
 const people=[...clients,...archivedClients.filter(c=>id&&c.id===clientId)];
 const visiblePeople=people.filter(c=>c.id===clientId||c.name.toLocaleLowerCase('ru-RU').includes(clientQuery.trim().toLocaleLowerCase('ru-RU')));
 const selectedPerson=people.find(c=>c.id===clientId);
 const change=(i:number,k:keyof Omit<ExerciseInput,'setDetails'|'unit'|'catalogId'>,v:string)=>setRows(old=>old.map((e,j)=>j===i?{...e,[k]:v,...(k==='name'?{catalogId:undefined}:{})}:e));
 const chooseExercise=(i:number,item:CatalogExercise)=>setRows(old=>old.map((e,j)=>j===i?{...e,name:item.name,catalogId:item.id}:e));
 const changeUnit=(i:number,unit:LoadUnit)=>setRows(old=>old.map((e,j)=>j===i?{...e,unit,load:'',setDetails:e.setDetails?.map(x=>({...x,load:''}))}:e));
 const changeSet=(i:number,j:number,k:keyof SetInput,v:string)=>setRows(old=>old.map((e,n)=>n===i?{...e,setDetails:e.setDetails?.map((set,m)=>m===j?{...set,[k]:v}:set)}:e));
 const startSets=(i:number)=>{try{const details=expandSets(rows[i]);setRows(old=>old.map((e,j)=>j===i?{...e,setDetails:details}:e));setError('');}catch(e){setError('Упражнение '+(i+1)+': '+(e instanceof Error?e.message:'Проверьте количество подходов'));reveal('row'+i);}};
 const grouped=(i:number)=>setRows(old=>old.map((e,j)=>{if(j!==i||!e.setDetails?.length)return e;const first=e.setDetails[0];if(!e.setDetails.every(x=>x.load===first.load&&x.reps===first.reps))return e;return {...e,load:first.load,reps:first.reps,sets:String(e.setDetails.length),setDetails:undefined};}));
 const save=async()=>{
  if(busy||loading||loadFailed||!draftReady||savedDraft.current)return;pilotAction('journal_save_attempt');setError('');
  try{
   if(!people.some(c=>c.id===clientId))throw Error('Выберите подопечного');
   const s=makeSession(date,title,rows);setBusy(true);savedDraft.current=true;
   const key:DraftKey=sessionKey?{kind:'session',sessionId:sessionKey,mode:sessionMode}:draftClient?{kind:'client',clientId:draftClient}:{kind:'inbox'};
   await commitAfterDraftWrites(async()=>{
    if(id)await updateJournal(id,clientId,s,key);
    else {const result=await importTrainingNotes(clientId,[s],undefined,undefined,key);if(!result.inserted)throw Error('Такая тренировка уже есть в истории');}
   },draftGeneration);
   pilotAction('journal_save_ok');leave();
  }catch(e){pilotAction('journal_save_error');savedDraft.current=false;const message=e instanceof Error?e.message:'Не удалось сохранить';setError(message);const row=message.match(/^Упражнение (\d+):/);if(row)reveal('row'+(Number(row[1])-1));else if(message.includes('подопечного'))reveal('client');else if(message.includes('дату')||message.includes('название тренировки'))reveal('details');else reveal('error');}finally{setBusy(false);}
 };
 const remove=()=>{if(!id||busy||loading)return;Alert.alert('Удалить тренировку из дневника?','Расписание и блоки не изменятся.',[{text:'Отмена',style:'cancel'},{text:'Удалить',style:'destructive',onPress:async()=>{if(savedDraft.current)return;savedDraft.current=true;setBusy(true);try{await commitAfterDraftWrites(()=>deleteJournal(id),draftGeneration);leave();}catch(e){savedDraft.current=false;setError(e instanceof Error?e.message:'Не удалось удалить');}finally{setBusy(false);}}}]);};
 return <SafeAreaView style={{flex:1,backgroundColor:colors.background}}>
  <View style={{paddingHorizontal:spacing.md,paddingVertical:8,flexDirection:'row',alignItems:'center',gap:8,borderBottomWidth:1,borderBottomColor:colors.border,backgroundColor:colors.surface}}><TouchableOpacity accessibilityRole="button" accessibilityLabel="Назад" disabled={busy} onPress={leave} style={{width:44,height:44,alignItems:'center',justifyContent:'center'}}><MaterialCommunityIcons name="chevron-left" size={28} color={colors.textPrimary}/></TouchableOpacity><View style={{flex:1,minWidth:0}}><Text variant="h4">{id?'Редактировать тренировку':'Новая тренировка'}</Text><Text variant="caption" color="secondary">Дневник тренировок</Text></View><HelpButton topic="journalEdit"/></View>
  <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}><FormScroll ref={scroll} testID="journal-form-scroll" keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:spacing.md,gap:12}}>
   {!draftReady?<Text color={draftError?'error':'secondary'}>{draftError||'Загрузка черновика…'}</Text>:loading?<Text>Загрузка…</Text>:loadFailed?<Text color="error">Не удалось открыть тренировку. Вернитесь в дневник.</Text>:<>
    {draftClient||inbox?<View style={{gap:4}}><Text variant="caption" color={draftError?'error':'secondary'}>{draftError||(draftRestored?'Восстановлен черновик.':inbox?'Черновик быстрой записи хранится отдельно от черновиков подопечных.':'Новая тренировка автоматически сохраняется в черновик на этом устройстве.')}</Text>{!draftError&&persistedDraft===draftSignature&&hasDraftContent({date,title,rows})?<Text variant="caption" color="success">Черновик сохранён</Text>:null}<Button title="Очистить черновик" size="sm" variant="ghost" disabled={busy} onPress={discardDraft}/></View>:null}
    {sessionKey?<View style={{gap:4}}><Text variant="caption" color={draftError?'error':'secondary'}>{draftError||(sessionRestored?'Восстановлен черновик изменений.':'Изменения автоматически сохраняются отдельно от исходной тренировки.')}</Text><Button title="Сбросить черновик" size="sm" variant="ghost" disabled={busy} onPress={discardSession}/></View>:null}
    {copyFrom&&!id?<Text color="secondary">Копия предыдущей тренировки. Укажите актуальные нагрузки и повторы перед сохранением. Исходная запись не изменится.</Text>:null}
    <View testID="journal-client-section" onLayout={anchor('client')} style={{gap:8,padding:12,borderRadius:14,backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border}}><Text variant="label">Подопечный</Text>
    {error.includes('подопечного')?<Text color="error">{error}</Text>:null}
    {initialClient&&selectedPerson?<View style={{flexDirection:'row',alignItems:'center',gap:10}}><Avatar name={selectedPerson.name} color={selectedPerson.avatarColor} size="md"/><Text weight="semibold" style={{flex:1,minWidth:0}}>{selectedPerson.name}</Text></View>:<>
     {people.length>5?<Input label="Поиск подопечного" value={clientQuery} onChangeText={setClientQuery} autoCorrect={false} placeholder="Имя" disabled={busy}/>:null}
     <View style={{gap:5}}>{visiblePeople.map(c=><TouchableOpacity key={c.id} accessibilityRole="button" accessibilityLabel={c.name} accessibilityState={{selected:clientId===c.id}} disabled={busy||templateBusy} onPress={()=>chooseClient(c.id)} style={{minHeight:48,padding:8,borderRadius:10,flexDirection:'row',alignItems:'center',gap:8,borderWidth:1,borderColor:clientId===c.id?colors.accent:colors.border,backgroundColor:clientId===c.id?colors.accentLight:colors.surfaceElevated}}><Avatar name={c.name} color={c.avatarColor} size="sm"/><Text style={{flex:1,minWidth:0}} weight={clientId===c.id?'semibold':'regular'}>{c.name}</Text>{clientId===c.id?<MaterialCommunityIcons name="check-circle" size={21} color={colors.accent}/>:null}</TouchableOpacity>)}</View>
     {people.length&&!visiblePeople.length?<Text color="secondary">Никого не найдено</Text>:null}
    </>}
    {!people.length&&<Text color="warning">Добавьте подопечного перед созданием тренировки.</Text>}
    </View>
    <View testID="journal-details-section" onLayout={anchor('details')} style={{gap:8,padding:12,borderRadius:14,backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border}}><Text variant="labelLarge" weight="semibold">Данные тренировки</Text>{error.includes('дату')||error.includes('название тренировки')?<Text color="error">{error}</Text>:null}<DateField label="Дата (ГГГГ-ММ-ДД)" disabled={busy} value={date} onChangeText={setDate}/>
    <Input label="Название" disabled={busy} value={title} onChangeText={setTitle}/></View>
    <Button title={templatesOpen?'Скрыть шаблоны':'Шаблоны тренировок'} variant="secondary" disabled={busy||templateBusy||!clientId} onPress={()=>{if(!templatesOpen){setTemplateName(title);setTemplatesError('');setTemplateRevision(n=>n+1);}setTemplatesOpen(v=>!v);}}/>
    {templatesOpen&&clientId?<View style={{backgroundColor:colors.surface,padding:12,borderRadius:12,gap:8}}>
     <Text variant="h4">Шаблоны подопечного</Text>
     <Text variant="caption" color="secondary">Личные шаблоны и старые общие. Веса и комментарии не переносятся.</Text>
     {!scopedTemplates?<Text color="secondary">Загрузка…</Text>:scopedTemplates.error?<Text color="error">{scopedTemplates.error}</Text>:scopedTemplates.rows.length?scopedTemplates.rows.map(t=><View key={t.id} style={{gap:6,paddingVertical:6,borderBottomWidth:1,borderColor:colors.border}}><Text weight="semibold">{t.name} · {t.rows.length} упр.</Text>{t.clientId===null?<Text variant="caption" color="secondary">Общий шаблон</Text>:null}{!id?<Button title="Применить шаблон" size="sm" variant="secondary" disabled={templateBusy||busy} onPress={()=>applyTemplate(t)}/>:null}</View>):<Text color="secondary">Шаблонов пока нет.</Text>}
     {clients.some(c=>c.id===clientId)?<><Input label="Название шаблона" value={templateName} onChangeText={setTemplateName} disabled={templateBusy||busy}/><Button title="Сохранить текущие упражнения как шаблон" loading={templateBusy} disabled={busy} onPress={()=>void saveTemplate()}/></>:null}
     {templatesError?<Text color="error">{templatesError}</Text>:null}
    </View>:null}
    {catalogError?<Text color="error">{catalogError}</Text>:null}
    <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8}}><Text variant="h3">Упражнения</Text><Text variant="caption" color="secondary">{rows.length} / 100</Text></View>
    {rows.map((r,i)=><View key={i} testID={'journal-exercise-'+i} onLayout={anchor('row'+i)} style={{padding:12,backgroundColor:colors.surface,borderRadius:16,borderWidth:1,borderColor:colors.border,gap:10}}>{error.startsWith('Упражнение '+(i+1)+':')?<Text color="error">{error}</Text>:null}
     <View style={{flexDirection:'row',alignItems:'center',gap:8}}><View style={{width:32,height:32,borderRadius:9,backgroundColor:colors.accentLight,alignItems:'center',justifyContent:'center'}}><Text color="accent" weight="bold">{i+1}</Text></View><Text variant="labelLarge" style={{flex:1,minWidth:0}} numberOfLines={2}>{r.name.trim()||'Упражнение'}</Text>{rows.length>1&&<Button size="sm" variant="ghost" title="Убрать" disabled={busy} onPress={()=>{setPicker(null);setSuggest(null);setRows(old=>old.filter((_,j)=>j!==i));}}/>}</View>
     <Input label="Название упражнения" disabled={busy} value={r.name} onChangeText={v=>{change(i,'name',v);setSuggest(i);}} autoCorrect={false}/>
     {suggest===i&&r.name.trim().length>=2?<View style={{gap:4}}>{searchExercises(r.name,'Все',custom).filter(e=>e.id!==r.catalogId).slice(0,6).map(e=><TouchableOpacity key={e.id} accessibilityRole="button" disabled={busy} onPress={()=>{chooseExercise(i,e);setSuggest(null);}} style={{padding:10,borderBottomWidth:1,borderColor:colors.border}}><Text>{e.name}</Text></TouchableOpacity>)}<Button title="Оставить своё название" variant="ghost" size="sm" onPress={()=>setSuggest(null)}/></View>:null}
     {r.catalogId?<Text variant="caption" color="secondary">Связано с каталогом. Изменение названия вручную снимет связь.</Text>:null}
     <Button title="Каталог упражнений" size="sm" variant="secondary" disabled={busy} onPress={()=>setPicker(v=>v===i?null:i)}/>
     {picker===i&&<ExercisePicker custom={custom} onCustomChange={setCustom} onChoose={item=>{chooseExercise(i,item);setPicker(null);setSuggest(null);}} onClose={()=>setPicker(null)}/>}
     <Text variant="label">Единицы нагрузки</Text>
     <View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}>{LOAD_UNITS.map(unit=><TouchableOpacity key={unit} accessibilityRole="button" accessibilityState={{selected:loadUnit(r.unit)===unit}} disabled={busy} onPress={()=>{if(loadUnit(r.unit)===unit)return;if(r.load.trim()||r.setDetails?.some(x=>x.load.trim()))Alert.alert('Изменить единицы?','Введённая нагрузка будет очищена. Повторы сохранятся.',[{text:'Отмена',style:'cancel'},{text:'Изменить',onPress:()=>changeUnit(i,unit)}]);else changeUnit(i,unit);}} style={{paddingHorizontal:10,paddingVertical:8,minHeight:38,justifyContent:'center',borderRadius:9,backgroundColor:loadUnit(r.unit)===unit?colors.accent:colors.surfaceElevated}}><Text variant="caption" color={loadUnit(r.unit)===unit?'inverse':'primary'}>{LOAD_LABELS[unit]}</Text></TouchableOpacity>)}</View>
     {r.setDetails!==undefined?<View style={{gap:8}}>
      <Text variant="label">Подходы отдельно</Text>
      {r.setDetails.map((set,j)=><View key={j} style={{flexDirection:'row',gap:8,alignItems:'center'}}>
       <Text variant="label" style={{minWidth:22}}>{j+1}</Text>
       <View style={{flex:1,minWidth:0}}><Input label={'Нагрузка '+(j+1)} keyboardType="decimal-pad" value={loadUnit(r.unit)==='bodyweight'?'0':set.load} onChangeText={v=>changeSet(i,j,'load',v)} disabled={busy||loadUnit(r.unit)==='bodyweight'}/></View>
       <View style={{flex:1,minWidth:0}}><Input label={'Повторы '+(j+1)} keyboardType="number-pad" value={set.reps} onChangeText={v=>changeSet(i,j,'reps',v)} disabled={busy}/></View>
       <Button title="−" size="sm" variant="ghost" disabled={busy||r.setDetails!.length<=1} onPress={()=>setRows(old=>old.map((e,n)=>n===i?{...e,setDetails:e.setDetails?.filter((_,m)=>m!==j)}:e))}/>
      </View>)}
      <Button title="+ Подход" size="sm" variant="secondary" disabled={busy||r.setDetails.length>=MAX_INDIVIDUAL_SETS} onPress={()=>setRows(old=>old.map((e,n)=>n===i&&e.setDetails?{...e,setDetails:[...e.setDetails,{...(e.setDetails[e.setDetails.length-1]??{load:'',reps:''})}]}:e))}/>
      {r.setDetails.length>0&&r.setDetails.every(x=>x.load===r.setDetails![0].load&&x.reps===r.setDetails![0].reps)?<Button title="Объединить одинаковые подходы" size="sm" variant="ghost" disabled={busy} onPress={()=>grouped(i)}/>:null}
     </View>:<>
     <View style={{flexDirection:'row',gap:8}}>
      <View style={{flex:1,minWidth:0}}><Input label="Нагрузка" keyboardType="decimal-pad" value={loadUnit(r.unit)==='bodyweight'?'0':r.load} disabled={busy||loadUnit(r.unit)==='bodyweight'} onChangeText={v=>change(i,'load',v)}/></View>
      <View style={{flex:1,minWidth:0}}><Input label="Подходы" disabled={busy} keyboardType="number-pad" value={r.sets} onChangeText={v=>change(i,'sets',v)}/></View>
      <View style={{flex:1,minWidth:0}}><Input label="Повторы" disabled={busy} keyboardType="number-pad" value={r.reps} onChangeText={v=>change(i,'reps',v)}/></View>
     </View>
     <Button title="Разный вес / повторы по подходам" size="sm" variant="secondary" disabled={busy} onPress={()=>startSets(i)}/>
     </>}
     <Input label="Исходная запись / комментарий" disabled={busy} value={r.raw} onChangeText={v=>change(i,'raw',v)}/>
    </View>)}
    <Button title="+ Упражнение" variant="secondary" disabled={busy||rows.length>=100} onPress={()=>setRows(old=>[...old,exerciseInput()])}/>
    {id&&<Button title="Удалить тренировку" variant="danger" disabled={busy} onPress={remove}/>}
   </>}
   <View onLayout={anchor('error')}>{error&&!error.includes('подопечного')&&!error.includes('дату')&&!error.includes('название тренировки')&&!/^Упражнение \d+:/.test(error)?<Text color="error">{error}</Text>:null}</View>
  </FormScroll>{draftReady&&!loading&&!loadFailed?<>{!id?<RestTimer disabled={busy}/>:null}<View style={{paddingHorizontal:spacing.md,paddingVertical:8,backgroundColor:colors.surface,borderTopWidth:1,borderTopColor:colors.border}}><Button title="Сохранить тренировку" fullWidth loading={busy} onPress={()=>void save()}/></View></>:null}</KeyboardAvoidingView>
 </SafeAreaView>;
}
