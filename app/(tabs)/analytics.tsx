import React,{useCallback,useRef,useState} from 'react';
import {View,ScrollView,TouchableOpacity} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useFocusEffect} from 'expo-router';
import {useTheme} from '@/hooks/useTheme';
import {useClients} from '@/hooks/useClients';
import {Text} from '@/components/Text';
import {Button} from '@/components/Button';
import {DateField} from '@/components/ScheduleFields';
import {analyticsRange,trainerAnalytics,validateAnalyticsRange,clientPeriodAnalytics} from '@/utils/trainerAnalytics';
import {getAnalyticsSnapshot,type AnalyticsSnapshot} from '@/db/analytics';
import {localDateKey} from '@/utils/calendarDate';

export default function AnalyticsScreen(){
 const {colors,spacing}=useTheme();
 const today=localDateKey(new Date());
 const [days,setDays]=useState<7|30|90|'custom'>(7);
 const [custom,setCustom]=useState(()=>analyticsRange(new Date(),30)),[draft,setDraft]=useState(custom),[rangeError,setRangeError]=useState('');
 const {from,to}=days==='custom'?custom:analyticsRange(new Date(),days),key=from+'|'+to;
 const {clients,archivedClients,loading:clientsLoading,error:clientsError,refresh:refreshClients}=useClients();
 const [snapshot,setSnapshot]=useState<{key:string;data:AnalyticsSnapshot|null;error:boolean}|null>(null),[revision,setRevision]=useState(0);
 const counter=useRef(0);
 useFocusEffect(useCallback(()=>{let active=true;const poll=()=>{const n=++counter.current;void getAnalyticsSnapshot(from,to).then(data=>{if(active&&n===counter.current)setSnapshot({key,data,error:false});},()=>{if(active&&n===counter.current)setSnapshot({key,data:null,error:true});});};poll();const timer=setInterval(poll,60000);return()=>{active=false;clearInterval(timer);};},[from,to,key,revision]));
 const current=snapshot?.key===key?snapshot:null,events=current?.data?.events??[];
 const stats=trainerAnalytics(events,[...clients,...archivedClients],from,to);
 const period=clientPeriodAnalytics(events,[...clients,...archivedClients],current?.data?.debits??[],from,to);
 const clientReady=!clientsLoading&&!clientsError,scheduleReady=!!current?.data&&!current.error,periodReady=clientReady&&scheduleReady;
 const tile=(label:string,value:string|number)=><View key={label} style={{flex:1,minWidth:0,padding:12,backgroundColor:colors.surface,borderRadius:14,borderWidth:1,borderColor:colors.border,gap:5}}><Text variant="caption" color="secondary">{label}</Text><Text variant="numberLarge" style={{fontSize:24,lineHeight:30,fontVariant:['tabular-nums']}}>{value}</Text></View>;
 const row=(items:{label:string;value:string|number}[])=><View style={{flexDirection:'row',gap:8}}>{items.map(x=>tile(x.label,x.value))}</View>;
 const max=Math.max(1,...stats.days.map(x=>x.count));
 const [showInactive,setShowInactive]=useState(false),[showAttended,setShowAttended]=useState(false);
 const apply=()=>{const issue=validateAnalyticsRange(draft.from,draft.to,today);setRangeError(issue??'');if(!issue){setCustom({...draft});setDays('custom');}};
 return <SafeAreaView style={{flex:1,backgroundColor:colors.background}} edges={['bottom','left','right']}>
 <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:spacing.md,gap:spacing.md,width:'100%',maxWidth:1100,alignSelf:'center'}}>
  <Text variant="h2">Аналитика тренера</Text>
  <Text variant="caption" color="secondary">Загрузка, проведённые занятия и клиентская база. Силовые показатели находятся в разделе «Прогресс».</Text>
  <Text variant="h4">Подопечные сейчас</Text>
  {clientsError?<><Text color="error">Не удалось загрузить подопечных</Text><Button title="Повторить загрузку клиентов" variant="secondary" onPress={()=>void refreshClients()}/></>:null}
  {row([{label:'Не в архиве',value:clientReady?stats.active:'—'},{label:'Архив',value:clientReady?stats.archived:'—'}])}
  {row([{label:'Онлайн',value:clientReady?stats.online:'—'},{label:'Офлайн',value:clientReady?stats.offline:'—'}])}
  {clientReady&&stats.unspecified>0?<Text variant="caption" color="secondary">У {stats.unspecified} подопечных формат занятий ещё не выбран.</Text>:null}
  <View style={{height:1,backgroundColor:colors.divider}}/>
  <Text variant="h4">Работа за период</Text>
  <View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}>{([7,30,90,'custom'] as const).map(n=><TouchableOpacity key={n} accessibilityRole="button" accessibilityState={{selected:n===days}} onPress={()=>{setRangeError('');if(n==='custom'){setDraft({from,to});setDays('custom');setCustom({from,to});}else setDays(n);}} style={{flex:1,minWidth:64,minHeight:44,alignItems:'center',justifyContent:'center',borderRadius:9,backgroundColor:n===days?colors.accent:colors.surfaceElevated}}><Text variant="bodySmall" color={n===days?'inverse':'primary'}>{n==='custom'?'Свой':n+' дней'}</Text></TouchableOpacity>)}</View>
  {days==='custom'?<View style={{padding:12,gap:8,borderRadius:12,backgroundColor:colors.surface}}><DateField label="Начало периода" value={draft.from} onChangeText={v=>{setDraft(d=>({...d,from:v}));setRangeError('');}}/><DateField label="Конец периода" value={draft.to} onChangeText={v=>{setDraft(d=>({...d,to:v}));setRangeError('');}}/>{rangeError?<Text color="error">{rangeError}</Text>:null}<Button title="Применить период" onPress={apply}/></View>:null}
  <Text variant="caption" color="secondary">{from} — {to} · только занятия тренера, без личных дел и своих тренировок</Text>
  {current?.error?<><Text color="error">Не удалось загрузить расписание</Text><Button title="Повторить загрузку расписания" variant="secondary" onPress={()=>setRevision(n=>n+1)}/></>:null}
  <View style={{padding:16,borderRadius:16,backgroundColor:colors.accentLight,borderWidth:1,borderColor:colors.accentMuted,gap:8}}><Text variant="labelLarge" color="accent">Проведено занятий</Text><Text variant="numberLarge" style={{fontSize:40,fontVariant:['tabular-nums']}}>{scheduleReady?stats.completed:'—'}</Text><Text color="secondary">{scheduleReady?Math.floor(stats.minutes/60)+' ч '+stats.minutes%60+' мин проведённых занятий':current?.error?'Данные недоступны':'Загрузка…'}</Text></View>
  {row([{label:'Запланировано',value:scheduleReady?stats.scheduled:'—'},{label:'Уникальные участники',value:scheduleReady?stats.served:'—'}])}
  {row([{label:'Отменено',value:scheduleReady?stats.cancelled:'—'},{label:'Неявки',value:scheduleReady?stats.noShow:'—'}])}
  <Text variant="h4">Активность подопечных</Text>
  {row([{label:'Посещали',value:periodReady?period.attended.length:'—'},{label:'Не посещали',value:periodReady?period.inactive.length:'—'}])}
  <Text variant="caption" color="secondary">Среди текущих неархивных подопечных: хотя бы одно завершённое занятие в расписании за выбранный период. Дневник отдельно не учитывается.</Text>
  {periodReady?<View style={{gap:6}}><Button title={showAttended?'Скрыть посещавших':'Показать посещавших'} size="sm" variant="secondary" onPress={()=>setShowAttended(v=>!v)}/>{showAttended?<View style={{gap:4}}>{period.attended.length?period.attended.map(c=><Text key={c.id}>{c.name}</Text>):<Text color="secondary">Нет посещавших</Text>}</View>:null}<Button title={showInactive?'Скрыть не посещавших':'Показать не посещавших'} size="sm" variant="secondary" onPress={()=>setShowInactive(v=>!v)}/>{showInactive?<View style={{gap:4}}>{period.inactive.length?period.inactive.map(c=><Text key={c.id}>{c.name}</Text>):<Text color="secondary">Все посещали занятия</Text>}</View>:null}</View>:null}
  <Text variant="h4">Конверсия вводных</Text>
  <View style={{padding:14,gap:10,backgroundColor:colors.surface,borderRadius:14,borderColor:colors.border,borderWidth:1}}>
   {row([{label:'Клиенты с вводной',value:periodReady?period.cohort:'—'},{label:'Продолжили занятия',value:periodReady?period.converted:'—'}])}
   {row([{label:'Конверсия',value:periodReady&&period.conversion!==null?period.conversion+'%':'—'},{label:'Занимались по блоку',value:periodReady?period.blockConverted:'—'}])}
   <Text variant="bodySmall" color="secondary">{periodReady&&period.blockConversion!==null?'Конверсия в занятия по блоку: '+period.blockConversion+'%. ':''}Факт оплаты не фиксируется: показатель по блоку подтверждает списание занятия, а не получение денег.</Text>
   <Text variant="caption" color="secondary">Уникальные клиенты с завершённой вводной в выбранном периоде и последующей завершённой персональной, сплит-, групповой или онлайн-тренировкой в этом же периоде. Повторные вводные не увеличивают число клиентов. Незавершённые занятия не учитываются.</Text>
   {periodReady&&period.anonymousIntros>0?<Text variant="caption" color="warning">Вводных без привязанного клиента: {period.anonymousIntros}. Они не участвуют в конверсии.</Text>:null}
  </View>
  {scheduleReady?<View style={{backgroundColor:colors.surface,borderRadius:12,padding:12,gap:10}}>
   <Text variant="h4">Проведённые занятия по дням</Text>
   {stats.days.length?stats.days.map(d=><View key={d.date} style={{gap:4}}><View style={{flexDirection:'row',justifyContent:'space-between'}}><Text variant="caption">{d.date}</Text><Text variant="caption">{d.count} · {d.minutes} мин</Text></View><View style={{height:10,borderRadius:5,backgroundColor:colors.border,overflow:'hidden'}}><View style={{height:10,width:(d.count/max*100)+'%' as `${number}%`,backgroundColor:colors.accent,borderRadius:5}}/></View></View>):<Text color="secondary">За выбранный период нет проведённых занятий.</Text>}
   <Text variant="caption" color="secondary">Сплит и групповые занятия считаются одним событием. Время — сумма длительностей, включая пересекающиеся занятия. Занятие через полночь относится к дате начала.</Text>
  </View>:null}
 </ScrollView>
 </SafeAreaView>;
}
