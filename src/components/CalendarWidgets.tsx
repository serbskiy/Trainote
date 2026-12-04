import React from 'react';
import {Dimensions,ScrollView,View,useWindowDimensions} from 'react-native';
import {Calendar,LocaleConfig,Timeline} from 'react-native-calendars';
import {useTheme} from '@/hooks/useTheme';
import {Text} from '@/components/Text';
import {EVENT_STATUSES,eventDaySegment} from '@/utils/schedule';
import {shiftLocalDate} from '@/utils/calendarViews';
import type {ScheduleEvent} from '@/db/schedule';
LocaleConfig.locales.ru={
 monthNames:['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'],
 monthNamesShort:['Янв','Фев','Мар','Апр','Май','Июн','Июл','Авг','Сен','Окт','Ноя','Дек'],
 dayNames:['Воскресенье','Понедельник','Вторник','Среда','Четверг','Пятница','Суббота'],
 dayNamesShort:['Вс','Пн','Вт','Ср','Чт','Пт','Сб'],
 today:'Сегодня',
};
LocaleConfig.defaultLocale='ru';
type Common={date:string;events:ScheduleEvent[]};
export function CalendarMonth({date,events,onSelect}:Common&{onSelect:(date:string)=>void}){
 const {colors,resolvedMode}=useTheme();
 const markedDates:Record<string,{marked?:boolean;dotColor?:string;selected?:boolean;selectedColor?:string;selectedTextColor?:string}>={};
 for(const e of events){markedDates[e.date]={marked:true,dotColor:colors.accent};const next=shiftLocalDate(e.date,1);if(eventDaySegment(e,next))markedDates[next]={marked:true,dotColor:colors.accent};}
 markedDates[date]={...markedDates[date],selected:true,selectedColor:colors.accent,selectedTextColor:colors.textInverse};
 return <Calendar key={date.slice(0,7)+resolvedMode} initialDate={date} firstDay={1} hideArrows disableMonthChange={false} showSixWeeks hideExtraDays={false} markedDates={markedDates} onDayPress={d=>onSelect(d.dateString)} theme={{backgroundColor:colors.background,calendarBackground:colors.background,dayTextColor:colors.textPrimary,monthTextColor:colors.textPrimary,textSectionTitleColor:colors.textSecondary,textDisabledColor:colors.textTertiary,todayTextColor:colors.accent,selectedDayBackgroundColor:colors.accent,selectedDayTextColor:colors.textInverse,arrowColor:colors.accent,dotColor:colors.accent}}/>;
}
function stamp(date:string,total:number){
 const next=total>=1440?shiftLocalDate(date,1):date,n=total%1440;
 return next+' '+String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')+':00';
}
export function DailyTimeline({date,events,onSelect}:Common&{onSelect:(event:ScheduleEvent)=>void}){
 const {colors,resolvedMode}=useTheme();const {width}=useWindowDimensions();
 const valid=events.filter(e=>eventDaySegment(e,date)!==null);
 const converted=valid.map(e=>({id:e.id,start:stamp(date,eventDaySegment(e,date)!.start),end:stamp(date,eventDaySegment(e,date)!.end),title:e.title,summary:e.participants.map(p=>p.name).join(', ')+' · '+EVENT_STATUSES[e.status],color:e.status==='cancelled'||e.status==='no_show'?colors.surfaceElevated:e.status==='completed'?colors.success:colors.accent}));
 // Wix uses screen width internally; keep horizontal scrolling available on narrower desktop panels.
 return <View style={{flex:1,minHeight:0}}>
  {valid.length!==events.length&&<Text variant="caption" color="warning">Некоторые события доступны только в списке.</Text>}
  <ScrollView horizontal style={{flex:1}} contentContainerStyle={{flexGrow:1}}>
   <View style={{width:Math.max(width,Dimensions.get('screen').width),flex:1}}>
    <Timeline key={date+resolvedMode} date={date} events={converted} start={0} end={24} format24h scrollToFirst overlapEventsSpacing={4} rightEdgeSpacing={12} timelineLeftInset={56} theme={{calendarBackground:colors.background,eventTitle:{color:colors.textInverse},eventSummary:{color:colors.textInverse},eventTimes:{color:colors.textInverse},timeLabel:{color:colors.textSecondary},line:{backgroundColor:colors.border},event:{borderColor:colors.border,borderRadius:8}}} onEventPress={e=>{const found=events.find(x=>x.id===e.id);if(found)onSelect(found);}}/>
   </View>
  </ScrollView>
 </View>;
}
