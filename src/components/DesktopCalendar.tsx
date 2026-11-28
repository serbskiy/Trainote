import React from 'react';
import {View,ScrollView,TouchableOpacity} from 'react-native';
import {useTheme} from '@/hooks/useTheme';
import {Text} from '@/components/Text';
import {MaterialCommunityIcons} from '@expo/vector-icons';
import type {ScheduleEvent} from '@/db/schedule';
import {EVENT_STATUSES,eventDaySegment,eventsOnDay,clockLabel} from '@/utils/schedule';
type Props={days:string[];date:string;today:string;month:boolean;events:ScheduleEvent[];onSelect:(d:string)=>void;onAdd:(d:string)=>void;onEvent:(e:ScheduleEvent)=>void};
const labels=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
export function DesktopCalendar({days,date,today,month,events,onSelect,onAdd,onEvent}:Props){
 const {colors}=useTheme();
 const weeks=Array.from({length:days.length/7},(_,i)=>days.slice(i*7,i*7+7));
 return <ScrollView style={{flex:1}} contentContainerStyle={{padding:16,gap:6}}>
  <View style={{flexDirection:'row',gap:6}}>{labels.map(l=><View key={l} style={{flex:1,minWidth:0,paddingVertical:8}}><Text color="secondary" align="center" weight="semibold">{l}</Text></View>)}</View>
  {weeks.map((week,i)=><View key={i} style={{flexDirection:'row',gap:6}}>{week.map(d=>{
   const list=eventsOnDay(events,d);
   const current=!month||d.slice(0,7)===date.slice(0,7),selected=d===date;
   const shown=month?list.slice(0,3):list;
   return <View key={d} style={{flex:1,minWidth:0,minHeight:month?112:430,borderWidth:selected?2:1,borderColor:selected?colors.accent:colors.border,borderRadius:10,padding:7,gap:6,backgroundColor:current?colors.surface:colors.background}}>
    <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:3}}>
     <TouchableOpacity accessibilityRole="button" accessibilityLabel={'Выбрать '+d} onPress={()=>onSelect(d)} style={{padding:4,flex:1}}><Text color={d===today||selected?'accent':current?'primary':'tertiary'} weight="bold">{Number(d.slice(-2))}{!month?'.'+d.slice(5,7):''}</Text></TouchableOpacity>
     <TouchableOpacity accessibilityRole="button" accessibilityLabel={'Добавить событие '+d} onPress={()=>onAdd(d)} style={{padding:4}}><MaterialCommunityIcons name="plus" size={18} color={colors.accent}/></TouchableOpacity>
    </View>
    {shown.map(e=><TouchableOpacity key={e.id} accessibilityRole="button" onPress={()=>onEvent(e)} style={{padding:6,gap:2,borderRadius:6,borderLeftWidth:3,borderLeftColor:e.status==='completed'?colors.success:e.status==='cancelled'||e.status==='no_show'?colors.error:colors.accent,backgroundColor:colors.surfaceElevated}}>
     <Text variant="caption" color="secondary">{clockLabel(eventDaySegment(e,d)!.start)}{!month?' – '+clockLabel(eventDaySegment(e,d)!.end):''}</Text>
     <Text weight="medium" variant="bodySmall" numberOfLines={month?1:3}>{eventDaySegment(e,d)!.continuation?'↳ ':''}{e.title}</Text>
     {!month&&<Text variant="caption" color="secondary">{EVENT_STATUSES[e.status]}</Text>}
    </TouchableOpacity>)}
    {month&&list.length>shown.length&&<TouchableOpacity accessibilityRole="button" onPress={()=>onSelect(d)}><Text color="accent" variant="caption">Ещё {list.length-shown.length}</Text></TouchableOpacity>}
   </View>;
  })}</View>)}
 </ScrollView>;
}
