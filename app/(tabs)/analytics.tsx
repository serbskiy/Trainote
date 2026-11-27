import React,{useState} from 'react';
import {View,ScrollView,TouchableOpacity} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useTheme} from '@/hooks/useTheme';
import {useClients} from '@/hooks/useClients';
import {useSchedule} from '@/hooks/useSchedule';
import {Text} from '@/components/Text';
import {Button} from '@/components/Button';
import {analyticsRange,trainerAnalytics} from '@/utils/trainerAnalytics';

export default function AnalyticsScreen(){
 const {colors,spacing}=useTheme();
 const [days,setDays]=useState<7|30>(7);
 const {from,to}=analyticsRange(new Date(),days);
 const {clients,archivedClients,loading:clientsLoading,error:clientsError,refresh:refreshClients}=useClients();
 const {events,loading,error,refresh}=useSchedule(from,to);
 const stats=trainerAnalytics(events,[...clients,...archivedClients],from,to);
 const clientReady=!clientsLoading&&!clientsError, scheduleReady=!loading&&!error;
 const tile=(label:string,value:string|number)=><View key={label} style={{flex:1,minWidth:0,padding:12,backgroundColor:colors.surface,borderRadius:14,borderWidth:1,borderColor:colors.border,gap:5}}><Text variant="caption" color="secondary">{label}</Text><Text variant="numberLarge" style={{fontVariant:['tabular-nums']}}>{value}</Text></View>;
 const row=(items:{label:string;value:string|number}[])=><View style={{flexDirection:'row',gap:8}}>{items.map(x=>tile(x.label,x.value))}</View>;
 const max=Math.max(1,...stats.days.map(x=>x.count));
 return <SafeAreaView style={{flex:1,backgroundColor:colors.background}} edges={['bottom','left','right']}>
 <ScrollView contentContainerStyle={{padding:spacing.md,gap:spacing.md,width:'100%',maxWidth:1100,alignSelf:'center'}}>
  <Text variant="h2">Аналитика тренера</Text>
  <Text variant="caption" color="secondary">Загрузка, проведённые занятия и клиентская база. Силовые показатели находятся в разделе «Прогресс».</Text>
  <Text variant="h4">Подопечные сейчас</Text>
  {clientsError?<><Text color="error">Не удалось загрузить подопечных</Text><Button title="Повторить загрузку клиентов" variant="secondary" onPress={()=>void refreshClients()}/></>:null}
  {row([{label:'Активные',value:clientReady?stats.active:'—'},{label:'Архив',value:clientReady?stats.archived:'—'}])}
  {row([{label:'Онлайн',value:clientReady?stats.online:'—'},{label:'Офлайн',value:clientReady?stats.offline:'—'},{label:'Не указан',value:clientReady?stats.unspecified:'—'}])}
  <View style={{height:1,backgroundColor:colors.divider}}/>
  <Text variant="h4">Работа за период</Text>
  <View style={{flexDirection:'row',gap:3,padding:3,backgroundColor:colors.surfaceElevated,borderRadius:12}}>{([7,30] as const).map(n=><TouchableOpacity key={n} accessibilityRole="button" accessibilityState={{selected:n===days}} onPress={()=>setDays(n)} style={{flex:1,minHeight:44,alignItems:'center',justifyContent:'center',borderRadius:9,backgroundColor:n===days?colors.accent:'transparent'}}><Text color={n===days?'inverse':'primary'}>{n} дней</Text></TouchableOpacity>)}</View>
  <Text variant="caption" color="secondary">{from} — {to} · только занятия тренера, без личных дел и своих тренировок</Text>
  {error?<><Text color="error">Не удалось загрузить расписание</Text><Button title="Повторить загрузку расписания" variant="secondary" onPress={()=>void refresh()}/></>:null}
  <View style={{padding:16,borderRadius:16,backgroundColor:colors.accentLight,borderWidth:1,borderColor:colors.accentMuted,gap:8}}><Text variant="labelLarge" color="accent">Проведено занятий</Text><Text variant="numberLarge" style={{fontSize:40,fontVariant:['tabular-nums']}}>{scheduleReady?stats.completed:'—'}</Text><Text color="secondary">{scheduleReady?Math.floor(stats.minutes/60)+' ч '+stats.minutes%60+' мин проведённых занятий':'Данные недоступны'}</Text></View>
  {row([{label:'Запланировано',value:scheduleReady?stats.scheduled:'—'},{label:'Уникальные участники',value:scheduleReady?stats.served:'—'}])}
  {row([{label:'Отменено',value:scheduleReady?stats.cancelled:'—'},{label:'Неявки',value:scheduleReady?stats.noShow:'—'}])}
  {scheduleReady?<View style={{backgroundColor:colors.surface,borderRadius:12,padding:12,gap:10}}>
   <Text variant="h4">Проведённые занятия по дням</Text>
   {stats.days.length?stats.days.map(d=><View key={d.date} style={{gap:4}}><View style={{flexDirection:'row',justifyContent:'space-between'}}><Text variant="caption">{d.date}</Text><Text variant="caption">{d.count} · {d.minutes} мин</Text></View><View style={{height:10,borderRadius:5,backgroundColor:colors.border,overflow:'hidden'}}><View style={{height:10,width:(d.count/max*100)+'%' as `${number}%`,backgroundColor:colors.accent,borderRadius:5}}/></View></View>):<Text color="secondary">За выбранный период нет проведённых занятий.</Text>}
   <Text variant="caption" color="secondary">Сплит и групповые занятия считаются одним событием. Время — сумма длительностей, включая пересекающиеся занятия.</Text>
  </View>:null}
 </ScrollView>
 </SafeAreaView>;
}
