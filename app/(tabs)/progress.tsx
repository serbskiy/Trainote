import {FormScroll} from '@/components/FormScroll';
import React,{useCallback,useMemo,useState} from 'react';
import {View,TouchableOpacity,KeyboardAvoidingView,Platform} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useRouter,useFocusEffect} from 'expo-router';
import {useTheme} from '@/hooks/useTheme';
import {useClients} from '@/hooks/useClients';
import {Text} from '@/components/Text';
import {Button} from '@/components/Button';
import {Avatar} from '@/components/Avatar';
import {Input} from '@/components/Input';
import {HelpButton} from '@/components/HelpButton';
import {JournalClientList,ClientFormat} from '@/components/JournalClientList';
import {TourAnchor} from '@/components/GuidedTour';
import {localDateKey} from '@/utils/calendarDate';
import {shiftLocalDate} from '@/utils/calendarViews';
import {getJournal,getJournalSummaries,type JournalSummary,type JournalSession} from '@/db/trainingNotes';
import {loadUnit,LOAD_LABELS,hasComparableLoad,hasComparableVolume,type LoadUnit} from '@/utils/loadUnits';
import {exerciseChoices,exerciseIdentity} from '@/utils/exerciseIdentity';
import {FULL_CATALOG} from '@/utils/exerciseSearch';
import {getCustomExercises} from '@/db/customExercises';
import type {CatalogExercise} from '@/data/exerciseCatalog';
import {exerciseSeries,bestRecordedSet,exerciseVolumeSeries} from '@/utils/journalEntry';
export default function ProgressScreen(){
 const {colors,spacing}=useTheme(),router=useRouter(),{clients,archivedClients,error:clientsError,refresh:refreshClients}=useClients();
 const [exerciseQuery,setExerciseQuery]=useState('');
 const [period,setPeriod]=useState<0|30|90|365>(0);
 const [custom,setCustom]=useState<CatalogExercise[]>([]);
 const [summaries,setSummaries]=useState<JournalSummary[]>([]),[loadedScope,setLoadedScope]=useState<string|null>(null);
 const [sessions,setSessions]=useState<JournalSession[]>([]),[selected,setSelected]=useState(''),[exercise,setExercise]=useState(''),[unit,setUnit]=useState<LoadUnit>('unspecified'),[error,setError]=useState('');
 const scopeKey=selected+'|'+period;
 const [retry,setRetry]=useState(0);
 useFocusEffect(useCallback(()=>{let active=true;const load=async()=>{try{if(selected){const today=localDateKey(new Date());const v=await getJournal({clientId:selected,...(period?{from:shiftLocalDate(today,1-period),to:today}:{})});const c=await getCustomExercises();if(active){setSessions(v);setCustom(c);}}else{const v=await getJournalSummaries();if(active)setSummaries(v);}if(active){setError('');setLoadedScope(scopeKey);}}catch{if(active){setError('Не удалось загрузить историю');setLoadedScope(scopeKey);}}};void load();return()=>{active=false;};},[selected,period,scopeKey,retry]));
 const person=[...clients,...archivedClients].find(c=>c.id===selected);
 const subset=useMemo(()=>(loadedScope===scopeKey&&!error?sessions:[]).filter(s=>s.clientId===selected),[loadedScope,scopeKey,error,sessions,selected]);
 const names=useMemo(()=>exerciseChoices(subset.flatMap(s=>s.exercises.filter(e=>!!bestRecordedSet(e))),[...FULL_CATALOG,...custom]),[subset,custom]);
 const selectedExercise=names.find(n=>n.key===exercise);
 const filteredNames=names.filter(n=>n.key===exercise||n.label.toLocaleLowerCase('ru-RU').includes(exerciseQuery.trim().toLocaleLowerCase('ru-RU')));
 const units=useMemo(()=>[...new Set(subset.flatMap(s=>s.exercises.filter(e=>exerciseIdentity(e)===exercise&&!!bestRecordedSet(e)).map(e=>loadUnit(e.unit))))],[subset,exercise]);
 const currentUnit=units.includes(unit)?unit:units[0]??'unspecified';
 const series=useMemo(()=>exerciseSeries(subset,{key:exercise},currentUnit),[subset,exercise,currentUnit]),max=series.reduce((m,p)=>Math.max(m,p.load),1);
 const [metric,setMetric]=useState<'load'|'volume'|'reps'>('load');
 const activeMetric=metric==='load'&&!hasComparableLoad(currentUnit)||metric==='volume'&&!hasComparableVolume(currentUnit)?'reps':metric;
 const volume=useMemo(()=>exerciseVolumeSeries(subset,{key:exercise},currentUnit),[subset,exercise,currentUnit]);
 const metricRows=activeMetric==='load'?series.map(p=>({date:p.date,value:p.load,label:p.load+' × '+p.sets+' × '+p.reps})):volume.map(p=>({date:p.date,value:activeMetric==='volume'?p.volume:p.reps,label:activeMetric==='volume'?String(Math.round(p.volume*100)/100):p.reps+' повторов · '+p.sets+' подходов'}));
 const metricMax=activeMetric==='load'?max:metricRows.reduce((m,p)=>Math.max(m,p.value),1);
 const chip=(label:string,active:boolean,action:()=>void,key=label)=><TouchableOpacity key={key} accessibilityRole="button" accessibilityState={{selected:active}} onPress={action} style={{paddingHorizontal:12,paddingVertical:8,minHeight:44,justifyContent:'center',borderRadius:10,borderWidth:1,borderColor:active?colors.accent:colors.border,backgroundColor:active?colors.accent:colors.surface}}><Text color={active?'inverse':'primary'} variant="bodySmall">{label}</Text></TouchableOpacity>;
 return <SafeAreaView style={{flex:1,backgroundColor:colors.background}} edges={['bottom','left','right']}>
  <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}><FormScroll keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:spacing.md,gap:spacing.md,width:'100%',maxWidth:1100,alignSelf:'center'}}>
   <View style={{flexDirection:'row',alignItems:'center'}}><Text variant="h2" style={{flex:1}}>Прогресс</Text><HelpButton topic="progress"/></View>
   {!person?<><TourAnchor id="journal"><Text variant="labelLarge">Выберите подопечного</Text></TourAnchor><JournalClientList clients={[...clients,...archivedClients]} summaries={summaries} summaryState={loadedScope!==scopeKey?'loading':error?'error':'ready'} onChoose={id=>{setSelected(id);setExercise('');setExerciseQuery('');}}/></>:<>
   <Button title="← Все подопечные" variant="ghost" onPress={()=>{setSelected('');setExercise('');setExerciseQuery('');}}/>
   <View style={{flexDirection:'row',alignItems:'center',gap:12,padding:14,backgroundColor:colors.surface,borderRadius:16,borderWidth:1,borderColor:colors.border}}><Avatar name={person.name} color={person.avatarColor} size="lg"/><View style={{flex:1,minWidth:0,gap:4}}><Text variant="h3">{person.name}</Text><ClientFormat client={person}/></View></View>
   <Button title="Тренировочный дневник" onPress={()=>router.push({pathname:'/training-notes',params:{clientId:person.id}})}/>
   {!person.archived?<Button title="+ Записать тренировку" variant="secondary" onPress={()=>router.push({pathname:'/journal-edit',params:{clientId:person.id}})}/>:null}
   <Text variant="label">Период анализа</Text><View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{([30,90,365,0] as const).map(n=>chip(n===0?'Вся история':n+' дней',period===n,()=>{setPeriod(n);setExercise('');setExerciseQuery('');},String(n)))}</View>
   {loadedScope!==scopeKey?<Text color="secondary">Загрузка истории…</Text>:error?null:<>
   <View style={{flexDirection:'row',gap:8}}>
    <View style={{flex:1,backgroundColor:colors.surface,borderRadius:14,borderWidth:1,borderColor:colors.border,padding:14}}><Text color="secondary" variant="caption">Тренировок за период</Text><Text variant="h2">{subset.length}</Text></View>
    <View style={{flex:1,backgroundColor:colors.surface,borderRadius:14,borderWidth:1,borderColor:colors.border,padding:14}}><Text color="secondary" variant="caption">Записей упражнений</Text><Text variant="h2">{subset.reduce((n,s)=>n+s.exercises.length,0)}</Text></View>
   </View>
   <Text variant="labelLarge">Прогресс по упражнению</Text>{names.length>6?<Input label="Поиск упражнения" value={exerciseQuery} onChangeText={setExerciseQuery} autoCorrect={false}/>:null}<View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{filteredNames.map(n=>chip(n.label,n.key===exercise,()=>{setExercise(n.key);setUnit('unspecified');setMetric('load');},n.key))}</View>
    {names.length>0&&!filteredNames.length?<Text color="secondary">Упражнения не найдены</Text>:null}
    {!names.length&&<Text color="secondary">Нет подтверждённых числовых записей для этого подопечного.</Text>}
    {exercise&&series.length>0?<View style={{backgroundColor:colors.surface,borderRadius:14,borderWidth:1,borderColor:colors.border,padding:14,gap:10}}>
     <Text variant="h4">{selectedExercise?.name??'Упражнение'}</Text>
     <View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{units.map(u=>chip(LOAD_LABELS[u],currentUnit===u,()=>setUnit(u),u))}</View>
     <View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{hasComparableLoad(currentUnit)?chip('Нагрузка',activeMetric==='load',()=>setMetric('load')):null}{hasComparableVolume(currentUnit)?chip('Объём',activeMetric==='volume',()=>setMetric('volume')):null}{chip('Повторения',activeMetric==='reps',()=>setMetric('reps'))}</View>
     <Text color="secondary" variant="caption">{activeMetric==='load'?currentUnit.startsWith('assistance')?'Минимальный записанный противовес за день (меньше — сложнее).':'Максимальная записанная нагрузка за день.':activeMetric==='volume'?'Сумма нагрузки × повторения по всем подходам за день.':'Сумма повторений по всем подходам за день.'} Единицы: {LOAD_LABELS[currentUnit]}. Сравнивайте только записи с одинаковым оборудованием. Неуказанные единицы не считаются килограммами.</Text>
     <View style={{backgroundColor:colors.accentLight,borderRadius:12,padding:12,gap:4}}><Text variant="caption" color="secondary">Последняя запись · {metricRows.at(-1)?.date}</Text><Text variant="numberLarge" color="accent">{metricRows.at(-1)?.label}</Text></View>
     <Text variant="label">Последние 20 записей</Text>
     {metricRows.slice(-20).map(p=><View key={p.date} style={{gap:4}}><View style={{flexDirection:'row',justifyContent:'space-between',gap:8}}><Text variant="caption">{p.date}</Text><Text variant="caption">{p.label}</Text></View><View style={{height:10,borderRadius:5,backgroundColor:colors.border,overflow:'hidden'}}><View style={{width:(p.value/metricMax*100)+'%' as `${number}%`,height:10,backgroundColor:colors.accent,borderRadius:5}}/></View></View>)}
    </View>:null}
   </>}
   </>}
   {error||clientsError?<><Text color="error">{clientsError?'Не удалось загрузить подопечных':error}</Text><Button title="Повторить загрузку" variant="secondary" onPress={()=>{void refreshClients();setRetry(n=>n+1);}}/></>:null}
   {selected&&loadedScope===scopeKey&&!error&&!subset.length&&<Text color="secondary">Нет тренировок за выбранный период. Измените период или добавьте тренировку.</Text>}
  </FormScroll></KeyboardAvoidingView>
 </SafeAreaView>;
}
