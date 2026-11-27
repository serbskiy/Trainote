import React from 'react';
import {View,ScrollView,RefreshControl,TouchableOpacity,useWindowDimensions,Platform} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useRouter} from 'expo-router';
import {MaterialCommunityIcons} from '@expo/vector-icons';
import {useTheme} from '@/hooks/useTheme';
import {useSchedule} from '@/hooks/useSchedule';
import {EVENT_KINDS,EVENT_STATUSES} from '@/utils/schedule';
import {localDateKey} from '@/utils/calendarDate';
import {Text} from '@/components/Text';
import {Button} from '@/components/Button';
import {Badge} from '@/components/Badge';
import {TourAnchor} from '@/components/GuidedTour';
export default function HomeScreen(){
 const router=useRouter(),{width}=useWindowDimensions(),{colors,spacing}=useTheme();
 const desktop=Platform.OS==='web'&&width>=1050;
 const {events:workouts,loading,error,refresh}=useSchedule(localDateKey(new Date()));
 const active=workouts.filter(w=>w.status!=='cancelled'&&w.status!=='no_show');
 const completed=active.filter(w=>w.status==='completed').length;
 const remaining=active.length-completed;
 const duration=active.reduce((sum,w)=>sum+w.duration,0);
 const ready=!loading&&!error;
 const [refreshing,setRefreshing]=React.useState(false);
 async function onRefresh(){setRefreshing(true);try{await refresh();}finally{setRefreshing(false);}}
 const iconButton=(name:'bell-outline'|'cog-outline',label:string,action:()=>void)=><TouchableOpacity accessibilityRole="button" accessibilityLabel={label} onPress={action} style={{width:44,height:44,alignItems:'center',justifyContent:'center',borderRadius:14,borderWidth:1,borderColor:colors.border,backgroundColor:colors.surface}}><MaterialCommunityIcons name={name} size={22} color={colors.textPrimary}/></TouchableOpacity>;
 const tile=(label:string,value:string)=><View key={label} style={{flex:1,minWidth:0,padding:12,borderRadius:14,backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,gap:5}}><Text variant="caption" color="secondary">{label}</Text><Text variant="numberLarge" style={{fontVariant:['tabular-nums']}}>{ready?value:'—'}</Text></View>;
 return <SafeAreaView style={{flex:1,backgroundColor:colors.background}} edges={['top','left','right']}>
  <ScrollView contentContainerStyle={{padding:desktop?28:spacing.md,paddingBottom:32,gap:18,width:'100%',maxWidth:1200,alignSelf:'center'}} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={()=>void onRefresh()} tintColor={colors.accent}/>}>
   <View style={{flexDirection:'row',alignItems:'center',gap:12}}>
    <View style={{flex:1,minWidth:0,gap:4}}>
     <View style={{flexDirection:'row',alignItems:'center',gap:8}}><View style={{width:30,height:30,borderRadius:10,backgroundColor:colors.accent,alignItems:'center',justifyContent:'center'}}><MaterialCommunityIcons name="dumbbell" size={19} color={colors.textInverse}/></View><Text variant="h4" weight="bold">Trainote</Text></View>
     <Text variant="caption" color="secondary">{new Date().toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long'})}</Text>
    </View>
    <TourAnchor id="controls" style={{flexDirection:'row',gap:8}}>{iconButton('bell-outline','Уведомления',()=>router.push('/notifications'))}{iconButton('cog-outline','Настройки',()=>router.push('/settings'))}</TourAnchor>
   </View>
   <TourAnchor id="workday" style={{gap:10}}>
    <Text variant="h2">Сегодня</Text>
    <View style={{padding:16,borderRadius:18,backgroundColor:colors.accentLight,borderWidth:1,borderColor:colors.accentMuted,gap:10}}>
     <Text variant="labelLarge" color="accent">Рабочий день</Text>
     <View style={{flexDirection:'row',alignItems:'baseline',gap:8,flexWrap:'wrap'}}><Text variant="numberLarge" style={{fontSize:40,fontVariant:['tabular-nums']}}>{ready?remaining:'—'}</Text><Text color="secondary">осталось событий</Text></View>
     <View style={{height:6,borderRadius:3,backgroundColor:colors.border,overflow:'hidden'}}><View style={{height:6,backgroundColor:colors.accent,borderRadius:3,width:(ready&&active.length?completed/active.length*100:0)+'%' as `${number}%`}}/></View>
     <Text variant="caption" color="secondary">{ready?completed+' из '+active.length+' завершено':loading?'Загрузка расписания…':'Расписание недоступно'}</Text>
    </View>
    <View style={{flexDirection:'row',gap:8}}>{tile('Всего событий',String(active.length))}{tile('Завершено',String(completed))}{tile('Нагрузка',duration+' мин')}</View>
   </TourAnchor>
   <View style={{gap:8}}>
    <Button title="Записать тренировку" leftIcon={<MaterialCommunityIcons name="notebook-outline" color={colors.textInverse} size={20}/>} fullWidth onPress={()=>router.push('/journal-edit')}/>
    <View style={{flexDirection:'row',gap:8}}><Button title="Календарь" variant="secondary" style={{flex:1}} onPress={()=>router.navigate('/(tabs)/calendar')}/><Button title="Подопечные" variant="secondary" style={{flex:1}} onPress={()=>router.navigate('/(tabs)/clients')}/></View>
   </View>
   <View style={{flexDirection:'row',alignItems:'center',gap:8}}><Text variant="h3" style={{flex:1}}>Расписание</Text><Button title="Открыть" size="sm" variant="ghost" onPress={()=>router.navigate('/(tabs)/calendar')}/></View>
   {loading?<Text color="secondary">Загрузка…</Text>:error?<View style={{gap:8}}><Text color="error">Не удалось загрузить расписание</Text><Button title="Повторить" variant="secondary" onPress={()=>void refresh()}/></View>:!workouts.length?<View style={{padding:24,alignItems:'center',gap:10,borderRadius:18,backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border}}><MaterialCommunityIcons name="calendar-blank-outline" size={32} color={colors.textSecondary}/><Text variant="h4">Расписание пусто</Text><Text color="secondary" align="center">Добавьте событие в календаре.</Text><Button title="Перейти в календарь" size="sm" onPress={()=>router.navigate('/(tabs)/calendar')}/></View>:<View style={{gap:8}}>{workouts.map(w=><View key={w.id} style={{padding:12,borderRadius:14,backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,flexDirection:'row',gap:12,alignItems:'flex-start'}}>
    <View style={{width:58,gap:4}}><Text variant="labelLarge" weight="bold" style={{fontVariant:['tabular-nums']}}>{w.time}</Text><Text variant="caption" color="secondary">{w.duration} мин</Text></View>
    <View style={{flex:1,minWidth:0,gap:5}}><Text weight="semibold" numberOfLines={2}>{w.participants.map(p=>p.name).join(', ')||w.title}</Text><Text variant="caption" color="secondary">{EVENT_KINDS[w.kind]}</Text><Badge variant={w.status==='completed'?'success':w.status==='cancelled'?'error':w.status==='no_show'?'warning':'default'}>{EVENT_STATUSES[w.status]}</Badge></View>
   </View>)}</View>}
  </ScrollView>
 </SafeAreaView>;
}
