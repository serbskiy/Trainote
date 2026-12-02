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
import {LOAD_LABELS} from '@/utils/loadUnits';
import {progressTracks,progressAchievements,trackSeries,type Achievement} from '@/utils/clientProgress';
import {ProgressLine} from '@/components/ProgressLine';
export default function ProgressScreen(){
 const {colors,spacing}=useTheme(),router=useRouter(),{clients,archivedClients,error:clientsError,refresh:refreshClients}=useClients();
 const [exerciseQuery,setExerciseQuery]=useState('');
 const [period,setPeriod]=useState<0|30|90|365>(0);
 const [summaries,setSummaries]=useState<JournalSummary[]>([]),[loadedScope,setLoadedScope]=useState<string|null>(null);
 const [sessions,setSessions]=useState<JournalSession[]>([]),[selected,setSelected]=useState(''),[exercise,setExercise]=useState(''),[error,setError]=useState('');
 const scopeKey=selected;
 const today=localDateKey(new Date());
 const [retry,setRetry]=useState(0);
 useFocusEffect(useCallback(()=>{let active=true;const load=async()=>{try{if(selected){const v=await getJournal({clientId:selected,to:today});if(active)setSessions(v);}else{const v=await getJournalSummaries();if(active)setSummaries(v);}if(active){setError('');setLoadedScope(scopeKey);}}catch{if(active){setError('Не удалось загрузить историю');setLoadedScope(scopeKey);}}};void load();return()=>{active=false;};},[selected,today,scopeKey,retry]));
 const person=[...clients,...archivedClients].find(c=>c.id===selected);
 const subset=useMemo(()=>(loadedScope===scopeKey&&!error?sessions:[]).filter(s=>s.clientId===selected),[loadedScope,scopeKey,error,sessions,selected]);
 const tracks=useMemo(()=>progressTracks(subset,today),[subset,today]);
 const achievements=useMemo(()=>progressAchievements(tracks,today),[tracks,today]);
 const from=period?shiftLocalDate(today,1-period):'0000-01-01';
 const visible=tracks.filter(t=>t.points.some(p=>p.date>=from));
 const chosen=visible.find(t=>t.key===exercise)??visible[0];
 const [metric,setMetric]=useState<'load'|'reps'>('load');
 const [reference,setReference]=useState<number|null>(null);
 const activeMetric=chosen?.unit==='bodyweight'?'reps':metric;
 const latest=chosen?.points.filter(p=>p.date>=from).at(-1);
 const refs=chosen?[...new Set(chosen.points.filter(p=>p.date>=from).map(p=>activeMetric==='load'?p.reps:p.load))].sort((a,b)=>a-b):[];
 const ref=reference!==null&&refs.includes(reference)?reference:latest?(activeMetric==='load'?latest.reps:latest.load):0;
 const series=chosen?trackSeries(chosen,from,activeMetric,ref,ref):[];
 const filtered=visible.filter(t=>t.name.toLocaleLowerCase('ru-RU').includes(exerciseQuery.trim().toLocaleLowerCase('ru-RU')));
 const resultLabel=(a:Achievement,p:Achievement['after'])=>a.unit==='bodyweight'?p.reps+' повт.':p.load+' '+LOAD_LABELS[a.unit]+' × '+p.reps;
 const achievementRow=(a:Achievement)=><View key={a.key} style={{padding:12,borderRadius:12,backgroundColor:colors.successLight,gap:4}}><Text weight="semibold" color="success">{a.name}{a.percent!==null?' · +'+Math.round(a.percent*10)/10+'%':''}</Text><Text variant="bodySmall">{resultLabel(a,a.before)} → {resultLabel(a,a.after)}</Text><Text variant="caption" color="secondary">{a.date} · {a.kind==='load'?'Нагрузка при тех же повторах':'Повторы при той же нагрузке'}</Text></View>;
 const chip=(label:string,active:boolean,action:()=>void,key=label)=><TouchableOpacity key={key} accessibilityRole="button" accessibilityState={{selected:active}} onPress={action} style={{paddingHorizontal:12,paddingVertical:8,minHeight:44,justifyContent:'center',borderRadius:10,borderWidth:1,borderColor:active?colors.accent:colors.border,backgroundColor:active?colors.accent:colors.surface}}><Text color={active?'inverse':'primary'} variant="bodySmall">{label}</Text></TouchableOpacity>;
 return <SafeAreaView style={{flex:1,backgroundColor:colors.background}} edges={['bottom','left','right']}>
  <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}><FormScroll keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:spacing.md,gap:spacing.md,width:'100%',maxWidth:1100,alignSelf:'center'}}>
   <View style={{flexDirection:'row',alignItems:'center'}}><Text variant="h2" style={{flex:1}}>Прогресс</Text><HelpButton topic="progress"/></View>
   {!person?<><TourAnchor id="journal"><Text variant="labelLarge">Выберите подопечного</Text></TourAnchor><JournalClientList clients={[...clients,...archivedClients]} summaries={summaries} summaryState={loadedScope!==scopeKey?'loading':error?'error':'ready'} onChoose={id=>{setSelected(id);setExercise('');setExerciseQuery('');setReference(null);}}/></>:<>
   <Button title="← Все подопечные" variant="ghost" onPress={()=>{setSelected('');setExercise('');setExerciseQuery('');}}/>
   <View style={{flexDirection:'row',alignItems:'center',gap:12,padding:14,backgroundColor:colors.surface,borderRadius:16,borderWidth:1,borderColor:colors.border}}><Avatar name={person.name} color={person.avatarColor} size="lg"/><View style={{flex:1,minWidth:0,gap:4}}><Text variant="h3">{person.name}</Text><ClientFormat client={person}/></View></View>
   <Button title="Тренировочный дневник" onPress={()=>router.push({pathname:'/training-notes',params:{clientId:person.id}})}/>
   {!person.archived?<Button title="+ Записать тренировку" variant="secondary" onPress={()=>router.push({pathname:'/journal-edit',params:{clientId:person.id}})}/>:null}
   <Text variant="label">Период анализа</Text><View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{([30,90,365,0] as const).map(n=>chip(n===0?'Вся история':n+' дней',period===n,()=>{setPeriod(n);setExercise('');setExerciseQuery('');},String(n)))}</View>
   {loadedScope!==scopeKey?<Text color="secondary">Загрузка истории…</Text>:error?null:<>
   <View style={{backgroundColor:colors.surface,borderRadius:16,borderWidth:1,borderColor:colors.border,padding:14,gap:10}}>
    <Text variant="h4">Результаты за последние 7 дней</Text>
    <View style={{flexDirection:'row',gap:10}}><View style={{flex:1,backgroundColor:colors.successLight,borderRadius:12,padding:12,gap:4}}><Text variant="numberLarge" color="success">{achievements.records.length}</Text><Text variant="caption">Упражнений с личным рекордом</Text></View><View style={{flex:1,backgroundColor:colors.surfaceElevated,borderRadius:12,padding:12,gap:4}}><Text variant="numberLarge">{achievements.weekly.length} из {achievements.comparable}</Text><Text variant="caption">С ростом к прошлым 7 дням</Text></View></View>
    {achievements.records.length?<><Text variant="label">Личные рекорды</Text>{achievements.records.map(achievementRow)}</>:<Text variant="caption" color="secondary">Пока нет новых подтверждённых рекордов. Первая запись — исходная точка.</Text>}
    {achievements.weekly.length?<><Text variant="label">Рост за неделю</Text>{achievements.weekly.map(achievementRow)}</>:<Text variant="caption" color="secondary">Для сравнения нужны записи с одинаковой нагрузкой или числом повторов в обеих неделях.</Text>}
   </View>
   <Text variant="caption" color="secondary">Тренировок за период</Text><Text variant="h3">{subset.filter(s=>s.date>=from).length}</Text>
   <Text variant="labelLarge">Прогресс по упражнению</Text>
   {!visible.length?<Text color="secondary">Нет подтверждённых числовых записей для этого подопечного.</Text>:null}
   {chosen?<View style={{backgroundColor:colors.surface,borderRadius:16,borderWidth:1,borderColor:colors.border,padding:14,gap:10}}>
    <Text variant="h4">{chosen.name}</Text><Text variant="caption" color="secondary">{LOAD_LABELS[chosen.unit]} · {chosen.days} дней записей</Text>
    <View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}>{chosen.unit!=='bodyweight'?chip('Рабочий вес',activeMetric==='load',()=>{setMetric('load');setReference(null);}):null}{chip('Повторения',activeMetric==='reps',()=>{setMetric('reps');setReference(null);})}</View>
    <Text variant="caption" color="secondary">{activeMetric==='load'?'Сравниваем при одинаковых повторах':'Сравниваем при одинаковой нагрузке'}</Text>
    <View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}>{refs.map(n=>chip(String(n)+(activeMetric==='load'?' повт.':' '+LOAD_LABELS[chosen.unit]),ref===n,()=>setReference(n),String(n)))}</View>
    {series.length?<><Text variant="numberLarge">{activeMetric==='load'?series.at(-1)!.load+' '+LOAD_LABELS[chosen.unit]:series.at(-1)!.reps+' повт.'}</Text><ProgressLine points={series.map(p=>({date:p.date,value:activeMetric==='load'?p.load:p.reps}))}/><Text variant="caption" color="secondary">{series.length} сопоставимых дней · {series.length<2?'Недостаточно данных для динамики':('Первая запись: '+(activeMetric==='load'?series[0].load:series[0].reps))}</Text></>:null}
    <Text variant="caption" color="secondary">Сравнивайте одинаковую технику и оборудование. Противовес меньше — сложнее. Неуказанные единицы и деления не участвуют в рекордах.</Text>
   </View>:null}
   {visible.length?<><Text variant="labelLarge">Упражнения по регулярности</Text><Input label="Поиск упражнения" value={exerciseQuery} onChangeText={setExerciseQuery} autoCorrect={false}/>{filtered.map(t=><TouchableOpacity key={t.key} accessibilityRole="button" accessibilityState={{selected:chosen?.key===t.key}} onPress={()=>{setExercise(t.key);setMetric('load');setReference(null);}} style={{padding:12,borderRadius:12,backgroundColor:colors.surface,borderWidth:1,borderColor:chosen?.key===t.key?colors.accent:colors.border,gap:4}}><Text weight="semibold">{t.name}</Text><Text variant="caption" color="secondary">{LOAD_LABELS[t.unit]} · {t.days} дней записей{achievements.records.some(r=>r.key===t.key)?' · Новый рекорд':''}</Text></TouchableOpacity>)}</>:null}
   </>}
   </>}
   {error||clientsError?<><Text color="error">{clientsError?'Не удалось загрузить подопечных':error}</Text><Button title="Повторить загрузку" variant="secondary" onPress={()=>{void refreshClients();setRetry(n=>n+1);}}/></>:null}
   {selected&&loadedScope===scopeKey&&!error&&!subset.length&&<Text color="secondary">Нет тренировок за выбранный период. Измените период или добавьте тренировку.</Text>}
  </FormScroll></KeyboardAvoidingView>
 </SafeAreaView>;
}
