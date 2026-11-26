import {FormScroll} from '@/components/FormScroll';
import React,{useCallback,useState} from 'react';
import {View,TouchableOpacity,KeyboardAvoidingView,Platform} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useRouter,useFocusEffect} from 'expo-router';
import {useTheme} from '@/hooks/useTheme';
import {useClients} from '@/hooks/useClients';
import {Text} from '@/components/Text';
import {Button} from '@/components/Button';
import {HelpButton} from '@/components/HelpButton';
import {JournalClientList,ClientFormat} from '@/components/JournalClientList';
import {TourAnchor} from '@/components/GuidedTour';
import {getJournal,getJournalSummaries,type JournalSummary,type JournalSession} from '@/db/trainingNotes';
import {loadUnit,LOAD_LABELS,hasComparableLoad,hasComparableVolume,type LoadUnit} from '@/utils/loadUnits';
import {exerciseChoices,exerciseIdentity} from '@/utils/exerciseIdentity';
import {FULL_CATALOG} from '@/utils/exerciseSearch';
import {getCustomExercises} from '@/db/customExercises';
import type {CatalogExercise} from '@/data/exerciseCatalog';
import {exerciseSeries,bestRecordedSet,exerciseVolumeSeries} from '@/utils/journalEntry';
export default function ProgressScreen(){
 const {colors,spacing}=useTheme(),router=useRouter(),{clients,archivedClients}=useClients();
 const [custom,setCustom]=useState<CatalogExercise[]>([]);
 const [summaries,setSummaries]=useState<JournalSummary[]>([]),[loadedScope,setLoadedScope]=useState<string|null>(null);
 const [sessions,setSessions]=useState<JournalSession[]>([]),[selected,setSelected]=useState(''),[exercise,setExercise]=useState(''),[unit,setUnit]=useState<LoadUnit>('unspecified'),[error,setError]=useState('');
 useFocusEffect(useCallback(()=>{let active=true;const load=async()=>{try{if(selected){const v=await getJournal({clientId:selected});const c=await getCustomExercises();if(active){setSessions(v);setCustom(c);}}else{const v=await getJournalSummaries();if(active)setSummaries(v);}if(active){setError('');setLoadedScope(selected);}}catch{if(active){setError('Не удалось загрузить историю');setLoadedScope(selected);}}};void load();return()=>{active=false;};},[selected]));
 const person=[...clients,...archivedClients].find(c=>c.id===selected);
 const subset=(loadedScope===selected&&!error?sessions:[]).filter(s=>s.clientId===selected);
 const names=exerciseChoices(subset.flatMap(s=>s.exercises.filter(e=>!!bestRecordedSet(e))),[...FULL_CATALOG,...custom]);
 const selectedExercise=names.find(n=>n.key===exercise);
 const units=[...new Set(subset.flatMap(s=>s.exercises.filter(e=>exerciseIdentity(e)===exercise&&!!bestRecordedSet(e)).map(e=>loadUnit(e.unit))))];
 const currentUnit=units.includes(unit)?unit:units[0]??'unspecified';
 const series=exerciseSeries(subset,{key:exercise},currentUnit),max=Math.max(1,...series.map(p=>p.load));
 const [metric,setMetric]=useState<'load'|'volume'|'reps'>('load');
 const activeMetric=metric==='load'&&!hasComparableLoad(currentUnit)||metric==='volume'&&!hasComparableVolume(currentUnit)?'reps':metric;
 const volume=exerciseVolumeSeries(subset,{key:exercise},currentUnit);
 const metricRows=activeMetric==='load'?series.map(p=>({date:p.date,value:p.load,label:p.load+' × '+p.sets+' × '+p.reps})):volume.map(p=>({date:p.date,value:activeMetric==='volume'?p.volume:p.reps,label:activeMetric==='volume'?String(Math.round(p.volume*100)/100):p.reps+' повторов · '+p.sets+' подходов'}));
 const metricMax=activeMetric==='load'?max:Math.max(1,...metricRows.map(p=>p.value));
 const chip=(label:string,active:boolean,action:()=>void,key=label)=><TouchableOpacity key={key} accessibilityRole="button" accessibilityState={{selected:active}} onPress={action} style={{padding:10,borderRadius:10,backgroundColor:active?colors.accent:colors.surface}}><Text color={active?'inverse':'primary'} variant="bodySmall">{label}</Text></TouchableOpacity>;
 return <SafeAreaView style={{flex:1,backgroundColor:colors.background}} edges={['top','bottom']}>
  <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}><FormScroll keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:spacing.md,gap:spacing.md,width:'100%',maxWidth:1100,alignSelf:'center'}}>
   <View style={{flexDirection:'row',alignItems:'center'}}><Text variant="h2" style={{flex:1}}>Прогресс</Text><HelpButton topic="progress"/></View>
   {!person?<><TourAnchor id="journal"><Text variant="labelLarge">Выберите подопечного</Text></TourAnchor><JournalClientList clients={[...clients,...archivedClients]} summaries={summaries} onChoose={id=>{setSelected(id);setExercise('');}}/></>:<>
   <Button title="← Все подопечные" variant="ghost" onPress={()=>{setSelected('');setExercise('');}}/>
   <Text variant="h3">{person.name}</Text><ClientFormat client={person}/>
   <Button title="Тренировочный дневник" onPress={()=>router.push({pathname:'/training-notes',params:{clientId:person.id}})}/>
   {!person.archived?<Button title="+ Записать тренировку" variant="secondary" onPress={()=>router.push({pathname:'/journal-edit',params:{clientId:person.id}})}/>:null}
   {loadedScope!==selected?<Text color="secondary">Загрузка истории…</Text>:error?null:<>
   <View style={{flexDirection:'row',gap:8}}>
    <View style={{flex:1,backgroundColor:colors.surface,borderRadius:12,padding:12}}><Text color="secondary" variant="caption">Тренировок в истории</Text><Text variant="h2">{subset.length}</Text></View>
    <View style={{flex:1,backgroundColor:colors.surface,borderRadius:12,padding:12}}><Text color="secondary" variant="caption">Записей упражнений</Text><Text variant="h2">{subset.reduce((n,s)=>n+s.exercises.length,0)}</Text></View>
   </View>
   <Text variant="labelLarge">Прогресс по упражнению</Text><View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{names.map(n=>chip(n.label,n.key===exercise,()=>{setExercise(n.key);setUnit('unspecified');setMetric('load');},n.key))}</View>
    {!names.length&&<Text color="secondary">Нет подтверждённых числовых записей для этого подопечного.</Text>}
    {exercise&&series.length>0?<View style={{backgroundColor:colors.surface,borderRadius:12,padding:12,gap:10}}>
     <Text variant="h4">{selectedExercise?.name??'Упражнение'}</Text>
     <View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{units.map(u=>chip(LOAD_LABELS[u],currentUnit===u,()=>setUnit(u),u))}</View>
     <View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{hasComparableLoad(currentUnit)?chip('Нагрузка',activeMetric==='load',()=>setMetric('load')):null}{hasComparableVolume(currentUnit)?chip('Объём',activeMetric==='volume',()=>setMetric('volume')):null}{chip('Повторения',activeMetric==='reps',()=>setMetric('reps'))}</View>
     <Text color="secondary" variant="caption">{activeMetric==='load'?currentUnit.startsWith('assistance')?'Минимальный записанный противовес за день (меньше — сложнее).':'Максимальная записанная нагрузка за день.':activeMetric==='volume'?'Сумма нагрузки × повторения по всем подходам за день.':'Сумма повторений по всем подходам за день.'} Единицы: {LOAD_LABELS[currentUnit]}. Сравнивайте только записи с одинаковым оборудованием. Неуказанные единицы не считаются килограммами.</Text>
     {metricRows.slice(-20).map(p=><View key={p.date} style={{gap:4}}><View style={{flexDirection:'row',justifyContent:'space-between',gap:8}}><Text variant="caption">{p.date}</Text><Text variant="caption">{p.label}</Text></View><View style={{height:10,borderRadius:5,backgroundColor:colors.border,overflow:'hidden'}}><View style={{width:(p.value/metricMax*100)+'%' as `${number}%`,height:10,backgroundColor:colors.accent,borderRadius:5}}/></View></View>)}
    </View>:null}
   </>}
   </>}
   {error?<Text color="error">{error}</Text>:null}
   {selected&&loadedScope===selected&&!error&&!subset.length&&<Text color="secondary">Добавьте тренировку вручную или импортируйте заметки, чтобы увидеть реальные данные.</Text>}
  </FormScroll></KeyboardAvoidingView>
 </SafeAreaView>;
}
