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
import {HelpButton} from '@/components/HelpButton';
import {JournalClientList,ClientFormat} from '@/components/JournalClientList';
import {TourAnchor} from '@/components/GuidedTour';
import {localDateKey} from '@/utils/calendarDate';
import {shiftLocalDate} from '@/utils/calendarViews';
import {getJournal,getJournalSummaries,type JournalSummary,type JournalSession} from '@/db/trainingNotes';
import {progressTracks,progressAchievements,progressTrends} from '@/utils/clientProgress';
import {ProgressCarousel} from '@/components/ProgressCarousel';
export default function ProgressScreen(){
 const {colors,spacing}=useTheme(),router=useRouter(),{clients,archivedClients,error:clientsError,refresh:refreshClients}=useClients();
 const [period,setPeriod]=useState<0|7|30|90|365>(7);
 const [summaries,setSummaries]=useState<JournalSummary[]>([]),[loadedScope,setLoadedScope]=useState<string|null>(null);
 const [sessions,setSessions]=useState<JournalSession[]>([]),[selected,setSelected]=useState(''),[error,setError]=useState('');
 const scopeKey=selected;
 const today=localDateKey(new Date());
 const [retry,setRetry]=useState(0);
 useFocusEffect(useCallback(()=>{let active=true;const load=async()=>{try{if(selected){const v=await getJournal({clientId:selected,to:today});if(active)setSessions(v);}else{const v=await getJournalSummaries();if(active)setSummaries(v);}if(active){setError('');setLoadedScope(scopeKey);}}catch{if(active){setError('Не удалось загрузить историю');setLoadedScope(scopeKey);}}};void load();return()=>{active=false;};},[selected,today,scopeKey,retry]));
 const person=[...clients,...archivedClients].find(c=>c.id===selected);
 const subset=useMemo(()=>(loadedScope===scopeKey&&!error?sessions:[]).filter(s=>s.clientId===selected),[loadedScope,scopeKey,error,sessions,selected]);
 const tracks=useMemo(()=>progressTracks(subset,today),[subset,today]);
 const achievements=useMemo(()=>progressAchievements(tracks,today),[tracks,today]);
 const from=period?shiftLocalDate(today,1-period):'0000-01-01';
 // All history uses the 30-day comparison; do not compare unbounded periods.
 const comparisonDays=period||30;
 const trends=useMemo(()=>progressTrends(tracks,today,comparisonDays),[tracks,today,comparisonDays]);
 const chip=(label:string,active:boolean,action:()=>void,key=label)=><TouchableOpacity key={key} accessibilityRole="button" accessibilityState={{selected:active}} onPress={action} style={{paddingHorizontal:12,paddingVertical:8,minHeight:44,justifyContent:'center',borderRadius:10,borderWidth:1,borderColor:active?colors.accent:colors.border,backgroundColor:active?colors.accent:colors.surface}}><Text color={active?'inverse':'primary'} variant="bodySmall">{label}</Text></TouchableOpacity>;
 return <SafeAreaView style={{flex:1,backgroundColor:colors.background}} edges={['bottom','left','right']}>
  <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}><FormScroll keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:spacing.md,gap:spacing.md,width:'100%',maxWidth:1100,alignSelf:'center'}}>
   <View style={{flexDirection:'row',alignItems:'center'}}><Text variant="h2" style={{flex:1}}>Прогресс</Text><HelpButton topic="progress"/></View>
   {!person?<><TourAnchor id="journal"><Text variant="labelLarge">Выберите подопечного</Text></TourAnchor><JournalClientList clients={[...clients,...archivedClients]} summaries={summaries} summaryState={loadedScope!==scopeKey?'loading':error?'error':'ready'} onChoose={id=>{setSelected(id);}}/></>:<>
   <Button title="← Все подопечные" variant="ghost" onPress={()=>{setSelected('');}}/>
   <View style={{flexDirection:'row',alignItems:'center',gap:12,padding:14,backgroundColor:colors.surface,borderRadius:16,borderWidth:1,borderColor:colors.border}}><Avatar name={person.name} color={person.avatarColor} size="lg"/><View style={{flex:1,minWidth:0,gap:4}}><Text variant="h3">{person.name}</Text><ClientFormat client={person}/></View></View>
   <Button title="Тренировочный дневник" onPress={()=>router.push({pathname:'/training-notes',params:{clientId:person.id}})}/>
   {!person.archived?<Button title="+ Записать тренировку" variant="secondary" onPress={()=>router.push({pathname:'/journal-edit',params:{clientId:person.id}})}/>:null}
   <Text variant="label">Период анализа</Text><View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{([7,30,90,365,0] as const).map(n=>chip(n===0?'Вся история':n+' дней',period===n,()=>{setPeriod(n);},String(n)))}</View>
   {loadedScope!==scopeKey?<Text color="secondary">Загрузка истории…</Text>:error?null:<>
   <View style={{gap:6}}><Text variant="h4">Динамика результатов</Text><Text variant="caption" color="secondary">Последние {comparisonDays} дней против предыдущих {comparisonDays} дней · лучшие сопоставимые подходы</Text></View>
   <ProgressCarousel key={selected+'|'+period} trends={trends} records={achievements.records}/>
   {!trends.length?<Text color="secondary">{tracks.length?'Пока недостаточно сопоставимых результатов в двух периодах. Запишите следующие тренировки.':'Нет подтверждённых числовых записей для этого подопечного.'}</Text>:null}
   <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',padding:12,backgroundColor:colors.surface,borderRadius:12}}><Text variant="caption" color="secondary">Тренировок за период</Text><Text variant="h3">{subset.filter(s=>s.date>=from).length}</Text></View>
   <Text variant="caption" color="secondary">Сравнение учитывает одинаковые повторения или нагрузку, а не разные упражнения. Изменение результата не доказывает рост мышц или потерю силы.</Text>
   </>}
   </>}
   {error||clientsError?<><Text color="error">{clientsError?'Не удалось загрузить подопечных':error}</Text><Button title="Повторить загрузку" variant="secondary" onPress={()=>{void refreshClients();setRetry(n=>n+1);}}/></>:null}
   {selected&&loadedScope===scopeKey&&!error&&!subset.length&&<Text color="secondary">Нет тренировок за выбранный период. Измените период или добавьте тренировку.</Text>}
  </FormScroll></KeyboardAvoidingView>
 </SafeAreaView>;
}
