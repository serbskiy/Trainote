import {pilotAction} from '@/utils/pilotLog';
import {FormScroll,useErrorScroll} from '@/components/FormScroll';
import React,{useState} from 'react';
import {View,ScrollView,TouchableOpacity,Modal,KeyboardAvoidingView,Platform,useWindowDimensions} from 'react-native';
import {SafeAreaProvider,SafeAreaView} from 'react-native-safe-area-context';
import {useRouter} from 'expo-router';
import {useTheme} from '@/hooks/useTheme';
import {useClients} from '@/hooks/useClients';
import {useSchedule} from '@/hooks/useSchedule';
import {Alert} from '@/utils/platformAlert';
import {DesktopCalendar} from '@/components/DesktopCalendar';
import {CalendarMonth,DailyTimeline} from '@/components/CalendarWidgets';
import {defaultBlockKind,eligibleBlockKind} from '@/utils/trainingBlocks';
import {monthDays,moveMonth,recurringDates,weeklyDates,shiftLocalDate} from '@/utils/calendarViews';
import {saveSchedule,saveWeeklySchedule,saveRecurringSchedule,inspectScheduleSeries,deleteSchedule,setScheduleStatus,type ScheduleEvent} from '@/db/schedule';
import {localDateKey,sessionCount} from '@/utils/calendarDate';
import {EVENT_KINDS,EVENT_STATUSES,validateEvent,validDate,overlaps,endTime,eventDaySegment,eventsOnDay,clockLabel,type EventDraft,type EventKind,type EventStatus} from '@/utils/schedule';
import {Text} from '@/components/Text';
import {HelpButton} from '@/components/HelpButton';
import {TourAnchor} from '@/components/GuidedTour';
import {Button} from '@/components/Button';
import {Input} from '@/components/Input';
import {DateField,TimeField} from '@/components/ScheduleFields';
import {Badge} from '@/components/Badge';
import {MaterialCommunityIcons} from '@expo/vector-icons';

function shift(date:string,days:number){const d=new Date(date+'T12:00:00');d.setDate(d.getDate()+days);return localDateKey(d);}
function monday(date:string){return shift(date,-((new Date(date+'T12:00:00').getDay()+6)%7));}
function pretty(date:string){return new Date(date+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'long'});}
function blank(date:string):EventDraft{return {title:'',kind:'personal',date,time:'10:00',duration:60,notes:'',status:'scheduled',clientIds:[],countBlock:true};}
function EventForm({initial,editing,onClose,onSaved}:{initial:EventDraft;editing?:ScheduleEvent;onClose:()=>void;onSaved:()=>Promise<void>}){
 const {colors,spacing}=useTheme();
 const {clients,loading,error}=useClients();
 const {scroll,anchor,reveal}=useErrorScroll();
 const [draft,setDraft]=useState(initial),[duration,setDuration]=useState(String(initial.duration));
 const [saving,setSaving]=useState(false),[problem,setProblem]=useState(''),[repeat,setRepeat]=useState('1');
 const [repeatMode,setRepeatMode]=useState<'count'|'days'>('count'),[weekdays,setWeekdays]=useState<number[]>([(new Date(initial.date+'T12:00:00Z').getUTCDay()+6)%7]),[until,setUntil]=useState(()=>shiftLocalDate(initial.date,28)),[interval,setInterval]=useState('1');
 const people=[...clients,...(editing?.participants??[]).filter(p=>!clients.some(c=>c.id===p.id))];
 const chooseKind=(kind:EventKind)=>setDraft(old=>({...old,kind,countBlock:defaultBlockKind(kind),clientIds:['personal_task','own_workout','study','routine','duty'].includes(kind)?[]:kind==='personal'||kind==='intro'?old.clientIds.slice(0,1):kind==='split'?old.clientIds.slice(0,2):old.clientIds}));
 const toggle=(id:string)=>setDraft(old=>({...old,clientIds:old.clientIds.includes(id)?old.clientIds.filter(x=>x!==id):old.kind==='personal'||old.kind==='intro'?[id]:old.kind==='split'?[...old.clientIds,id].slice(-2):[...old.clientIds,id]}));
 const reschedule=(changes:Partial<EventDraft>)=>setDraft(old=>({...old,...changes,status:old.status==='completed'?'scheduled':old.status}));
 const save=async()=>{
  if(saving)return;
  const next={...draft,title:draft.title.trim()||EVENT_KINDS[draft.kind],duration:Number(duration)};
  const issue=validateEvent(next);if(issue){setProblem(issue);reveal(issue.includes('подопечного')||issue.includes('подопечных')||issue.includes('Участники')?'participants':issue.includes('дату')?'date':issue.includes('время')?'time':issue.includes('Длительность')||issue.includes('полночь')?'duration':'problem');return;}
  setSaving(true);setProblem('');
  try{
   if(editing||repeatMode==='count'&&repeat==='1'){await saveSchedule(next,editing?.id);pilotAction('calendar_save_ok');await onSaved();onClose();return;}
   const pattern={weekdays,until,interval:Number(interval)};
   const dates=repeatMode==='days'?recurringDates(next.date,pattern):weeklyDates(next.date,Number(repeat));
   if(dates.some(d=>d<localDateKey(new Date())))throw Error('Серия не может начинаться в прошлом');
   const report=await inspectScheduleSeries(next,dates);
   if(report.duplicates)throw Error('Найдено повторяющихся событий: '+report.duplicates+'. Измените даты серии.');
   const commit=async()=>{setSaving(true);try{if(repeatMode==='days')await saveRecurringSchedule(next,pattern,report.conflicts>0);else await saveWeeklySchedule(next,Number(repeat),report.conflicts>0);pilotAction('calendar_save_ok');await onSaved();onClose();}catch(e){pilotAction('calendar_save_error');setProblem(e instanceof Error?e.message:'Не удалось сохранить');reveal('problem');}finally{setSaving(false);}};
   Alert.alert('Создать серию?', 'Будет создано занятий: '+dates.length+'. '+(report.conflicts?'Пересечения с расписанием: '+report.conflicts+'. Проверьте, что они допустимы.':'Пересечений не найдено.'),[{text:'Отмена',style:'cancel'},{text:'Создать',onPress:()=>void commit()}]);
  }
  catch(e){pilotAction('calendar_save_error');setProblem(e instanceof Error?e.message:'Не удалось сохранить');reveal('problem');}finally{setSaving(false);}
 };
 const remove=()=>{if(!editing||saving)return;Alert.alert('Удалить событие?', 'Удаляется только выбранное событие календаря. История дневника не меняется.',[{text:'Отмена',style:'cancel'},{text:'Удалить',style:'destructive',onPress:async()=>{setSaving(true);try{await deleteSchedule(editing.id);await onSaved();onClose();}catch(e){setProblem(e instanceof Error?e.message:'Не удалось удалить');}finally{setSaving(false);}}}]);};
 const chip=(label:string,selected:boolean,press:()=>void,key=label)=><TouchableOpacity key={key} accessibilityRole="button" accessibilityState={{selected}} onPress={press} style={{paddingHorizontal:12,paddingVertical:9,minHeight:44,justifyContent:'center',borderRadius:12,backgroundColor:selected?colors.accent:colors.surface,borderWidth:1,borderColor:selected?colors.accent:colors.border}}><Text color={selected?'inverse':'primary'} variant="bodySmall">{label}</Text></TouchableOpacity>;
 return <Modal visible animationType="slide" presentationStyle="fullScreen" statusBarTranslucent={false} onRequestClose={()=>{if(!saving)onClose();}}>
  <SafeAreaProvider style={{flex:1,backgroundColor:colors.background}}><SafeAreaView edges={['top','bottom','left','right']} style={{flex:1,backgroundColor:colors.background,width:'100%',maxWidth:Platform.OS==='web'?760:undefined,alignSelf:'center'}}>
   <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}>
    <View style={{padding:spacing.md,flexDirection:'row',alignItems:'center',gap:8}}>
     <Text variant="h2" style={{flex:1,minWidth:0}}>{editing?'Событие':'Новое событие'}</Text>
     <Button title="Закрыть" size="sm" variant="ghost" disabled={saving} onPress={onClose}/>
    </View>
    <FormScroll ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:spacing.md,gap:spacing.md}}>
     <View style={{flexDirection:'row',alignItems:'center'}}><Text variant="label" style={{flex:1}}>Тип события</Text><HelpButton topic="event"/></View>
     <View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{(Object.keys(EVENT_KINDS) as EventKind[]).filter(k=>k!=='routine'||draft.kind==='routine').map(k=>chip(EVENT_KINDS[k],draft.kind===k,()=>chooseKind(k),k))}</View>
     <Input label="Название (необязательно)" value={draft.title} onChangeText={title=>setDraft(d=>({...d,title}))} placeholder={EVENT_KINDS[draft.kind]}/>
     {!['personal_task','own_workout','study','routine','duty'].includes(draft.kind)&&<View onLayout={anchor('participants')} style={{gap:8}}><Text variant="label">Участники</Text>{/подопечн|Участники/.test(problem)?<Text color="error">{problem}</Text>:null}
      {loading?<Text color="secondary">Загрузка…</Text>:error?<Text color="error">Не удалось загрузить подопечных</Text>:people.length===0?<Text color="secondary">Подопечных пока нет. События без участников доступны.</Text>:<View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{people.map(p=>chip(p.name,draft.clientIds.includes(p.id),()=>toggle(p.id),p.id))}</View>}
     </View>}
     <View onLayout={anchor('date')}><DateField disabled={saving} error={problem.includes('дату')?problem:undefined} label="Дата (ГГГГ-ММ-ДД)" value={draft.date} onChangeText={date=>reschedule({date})}/></View>
     <View onLayout={anchor('time')}><TimeField disabled={saving} error={problem.includes('время')?problem:undefined} label="Время (ЧЧ:ММ)" value={draft.time} onChangeText={time=>reschedule({time})}/></View>
     <View onLayout={anchor('duration')}><TimeField duration disabled={saving} error={/Длительность/.test(problem)?problem:undefined} label="Длительность, минут" value={duration} onChangeText={v=>{setDuration(v);if(v!==duration)reschedule({});}}/></View>
     <Input label="Заметки" value={draft.notes} onChangeText={notes=>setDraft(d=>({...d,notes}))}/>
     {eligibleBlockKind(draft.kind)&&<TouchableOpacity accessibilityRole="checkbox" accessibilityState={{checked:!!draft.countBlock}} onPress={()=>setDraft(d=>({...d,countBlock:!d.countBlock}))} style={{padding:12,borderRadius:12,backgroundColor:colors.surface,gap:4}}><Text>{draft.countBlock?'☑':'☐'} Учитывать в блоке тренировок</Text><Text color="secondary" variant="caption">При завершении по одному занятию на участника, если есть подходящий блок.</Text></TouchableOpacity>}
     {!editing&&<><Text variant="label">Повторения</Text><View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{chip('По количеству',repeatMode==='count',()=>setRepeatMode('count'))}{chip('По дням недели',repeatMode==='days',()=>setRepeatMode('days'))}</View>{repeatMode==='count'?<Input label="Повторить каждую неделю (количество событий, 1–12)" value={repeat} onChangeText={setRepeat} keyboardType="number-pad"/>:<><View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map((day,i)=>chip(day,weekdays.includes(i),()=>setWeekdays(old=>old.includes(i)?old.filter(d=>d!==i):[...old,i])))}</View><Input label="Интервал недель (1–4)" value={interval} onChangeText={setInterval} keyboardType="number-pad"/><DateField disabled={saving} label="Повторять до (ГГГГ-ММ-ДД)" value={until} onChangeText={setUntil}/></>}<Text variant="caption" color="secondary">1 — только выбранный день. В серии до 120 отдельных событий. После создания каждое можно переносить или отменять независимо.</Text></>}
     {editing&&<><Text variant="label">Статус</Text><View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{(Object.keys(EVENT_STATUSES) as EventStatus[]).map(s=>chip(EVENT_STATUSES[s],draft.status===s,()=>setDraft(d=>({...d,status:s})),s))}</View></>}
     {editing&&<Button title="Удалить событие" variant="danger" disabled={saving} onPress={remove}/>}
     <View onLayout={anchor('problem')}>{problem?<Text color="error">{problem}</Text>:null}</View>
     <Text variant="caption" color="secondary">Пересечения разрешены. Автозавершение можно отключить в настройках уведомлений. Отмена и неявка не списываются.</Text>
    </FormScroll>
    <View style={{padding:spacing.md,backgroundColor:colors.surface,borderTopWidth:1,borderTopColor:colors.border}}><Button fullWidth title="Сохранить" loading={saving} onPress={()=>void save()}/></View>
   </KeyboardAvoidingView>
  </SafeAreaView></SafeAreaProvider>
 </Modal>;
}
export default function CalendarScreen(){
 const {colors,spacing}=useTheme(),today=localDateKey(new Date()),router=useRouter();
 const {width}=useWindowDimensions(),desktop=Platform.OS==='web'&&width>=1000;
 const [date,setDate]=useState(today),[mode,setMode]=useState<'day'|'week'|'month'>(desktop?'week':'day');
 const [jump,setJump]=useState(''),[jumpError,setJumpError]=useState(''),[jumpOpen,setJumpOpen]=useState(false);
 const [timeline,setTimeline]=useState(false);
 const [form,setForm]=useState<{initial:EventDraft;editing?:ScheduleEvent}|null>(null);
 const weekStart=monday(date),monthGrid=monthDays(date);
 const start=mode==='month'?monthGrid[0]:weekStart,end=mode==='month'?monthGrid[41]:shift(weekStart,6);
 const {events,loading,error,refresh}=useSchedule(shiftLocalDate(start,-1),shiftLocalDate(end,1));
 const days=mode==='month'?monthGrid:Array.from({length:7},(_,i)=>shift(weekStart,i));
 const navigate=(direction:number)=>setDate(old=>mode==='month'?moveMonth(old,direction):shift(old,(mode==='day'?1:7)*direction));
 const [statusOpen,setStatusOpen]=useState<string|null>(null),[statusBusy,setStatusBusy]=useState(false);
 const quickStatus=async(id:string,status:EventStatus)=>{if(statusBusy)return;setStatusBusy(true);try{await setScheduleStatus(id,status);pilotAction('calendar_status_ok');await refresh();setStatusOpen(null);}catch(e){pilotAction('calendar_status_error');Alert.alert('Не удалось изменить статус',e instanceof Error?e.message:'Попробуйте снова');}finally{setStatusBusy(false);}};
 const active=events.filter(e=>e.status!=='cancelled'&&e.status!=='no_show');
 const renderEvent=(e:ScheduleEvent,d:string)=>{
  const segment=eventDaySegment(e,d)!;
  const collision=active.some(a=>a.id===e.id)&&active.some(o=>o.id!==e.id&&overlaps(e,o));
  const statusTone=e.status==='cancelled'?'error':e.status==='completed'?'success':e.status==='no_show'?'warning':'accent';
  return <View key={e.id} style={{gap:6}}><TouchableOpacity accessibilityRole="button" accessibilityLabel={e.time+' '+e.title+' '+EVENT_STATUSES[e.status]} onPress={()=>setForm({initial:{...e,clientIds:[...e.clientIds]},editing:e})} activeOpacity={0.8} style={{flexDirection:'row',backgroundColor:colors.surface,borderRadius:14,padding:12,gap:12,borderWidth:1,borderColor:colors.border,borderLeftWidth:3,borderLeftColor:colors[statusTone]}}>
   <View style={{width:58,gap:3}}><Text weight="bold" style={{fontVariant:['tabular-nums']}}>{clockLabel(segment.start)}</Text><Text variant="caption" color="secondary">{clockLabel(segment.end)}</Text><Text variant="caption" color="secondary">{segment.end-segment.start} мин</Text></View>
   <View style={{flex:1,minWidth:0,gap:5}}>
    <Text weight="semibold">{e.title}</Text>{segment.continuation||segment.continues?<Text variant="caption" color="accent">{segment.continuation?'Продолжение с предыдущего дня':'До '+endTime(e.time,e.duration)}</Text>:null}
    <Text variant="caption" color="secondary">{EVENT_KINDS[e.kind]}{e.participants.length?' · '+e.participants.map(p=>p.name).join(', '):''}</Text>
    <Badge variant={statusTone}>{EVENT_STATUSES[e.status]}</Badge>
    {collision&&<Text variant="caption" color="warning">Пересечение с другим событием</Text>}
   </View>
   <MaterialCommunityIcons name="chevron-right" size={20} color={colors.textSecondary}/>
  </TouchableOpacity>
  <Button title={statusOpen===e.id?'Скрыть статусы':'Изменить статус'} size="sm" variant="ghost" disabled={statusBusy} onPress={()=>setStatusOpen(v=>v===e.id?null:e.id)}/>
  {statusOpen===e.id?<View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}>{(Object.keys(EVENT_STATUSES) as EventStatus[]).filter(s=>s!==e.status&&!(s==='completed'&&e.date>today)).map(s=><Button key={s} title={EVENT_STATUSES[s]} size="sm" variant="secondary" disabled={statusBusy} onPress={()=>void quickStatus(e.id,s)}/>)}</View>:null}</View>;
 };
 const renderDay=(d:string)=>{const list=eventsOnDay(events,d);return <View key={d} style={{gap:8}}>
  <View style={{flexDirection:'row',alignItems:'center',gap:8}}><Text variant="h4" style={{flex:1,minWidth:0}}>{pretty(d)}</Text><Text variant="body" weight="medium" color="secondary">{sessionCount(list.length)}</Text>{mode==='week'?<TouchableOpacity accessibilityRole="button" accessibilityLabel={'Добавить событие '+pretty(d)} onPress={()=>setForm({initial:blank(d)})} style={{width:44,height:44,alignItems:'center',justifyContent:'center'}}><MaterialCommunityIcons name="plus-circle-outline" size={25} color={colors.accent}/></TouchableOpacity>:null}</View>
  {list.length?list.map(e=>renderEvent(e,d)):<Text color="secondary" variant="bodySmall">Нет событий</Text>}
 </View>};
 return <SafeAreaView style={{flex:1,backgroundColor:colors.background}} edges={['left','right']}>
  <View style={{paddingHorizontal:desktop?20:spacing.md,paddingVertical:12,gap:10}}>
   <TourAnchor id="calendar" style={{flexDirection:'row',alignItems:'center',gap:4}}><Text variant={width<360?"h4":"h2"} style={{flex:1,minWidth:0}}>Календарь</Text><HelpButton topic="calendar"/><Button title="+ Событие" size="sm" onPress={()=>setForm({initial:blank(date)})}/></TourAnchor>
   <Button title="Импорт расписания" size="sm" variant="secondary" onPress={()=>router.push({pathname:'/import-table',params:{scope:'calendar',date}})}/>
   <View style={{flexDirection:'row',gap:6,alignItems:'center'}}>
    <View style={{flex:1,flexDirection:'row',backgroundColor:colors.surfaceElevated,borderRadius:12,padding:3,gap:2}}>{([['day','День'],['week','Неделя'],['month','Месяц']] as const).map(([key,label])=><TouchableOpacity key={key} accessibilityRole="button" accessibilityState={{selected:mode===key}} onPress={()=>setMode(key)} style={{flex:1,minHeight:44,alignItems:'center',justifyContent:'center',borderRadius:9,backgroundColor:mode===key?colors.accent:'transparent'}}><Text variant="bodySmall" weight="medium" color={mode===key?'inverse':'secondary'}>{label}</Text></TouchableOpacity>)}</View>
    <Button title="Сегодня" size="sm" variant="ghost" onPress={()=>setDate(today)}/>
   </View>
   <View style={{flexDirection:'row',alignItems:'center',gap:8}}>
    <TouchableOpacity accessibilityRole="button" accessibilityLabel="Предыдущий период" style={{width:44,height:44,alignItems:'center',justifyContent:'center'}} onPress={()=>navigate(-1)}><MaterialCommunityIcons name="chevron-left" size={28} color={colors.textPrimary}/></TouchableOpacity>
    <Text variant="labelLarge" align="center" style={{flex:1,minWidth:0}}>{mode==='month'?new Date(date+'T12:00:00').toLocaleDateString('ru-RU',{month:'long',year:'numeric'}):mode==='day'?pretty(date)+' '+date.slice(0,4):pretty(start)+' – '+pretty(end)+' '+date.slice(0,4)}</Text>
    <TouchableOpacity accessibilityRole="button" accessibilityLabel="Следующий период" style={{width:44,height:44,alignItems:'center',justifyContent:'center'}} onPress={()=>navigate(1)}><MaterialCommunityIcons name="chevron-right" size={28} color={colors.textPrimary}/></TouchableOpacity>
   </View>
   {jumpOpen?<View style={{gap:6,padding:10,backgroundColor:colors.surface,borderRadius:12}}><View style={{flexDirection:'row',alignItems:'flex-end',gap:8,flexWrap:'wrap'}}><View style={{flex:1,minWidth:140}}><DateField label="Перейти к дате" value={jump} placeholder="ГГГГ-ММ-ДД" onChangeText={v=>{setJump(v);setJumpError('');}}/></View><Button size="sm" title="Перейти" variant="secondary" onPress={()=>{if(!validDate(jump)||jump<'1900-01-01'||jump>'2199-12-31'){setJumpError('Введите дату 1900–2199 в формате ГГГГ-ММ-ДД');return;}setDate(jump);setJumpError('');setJumpOpen(false);}}/></View>{jumpError?<Text color="error" variant="caption">{jumpError}</Text>:null}</View>:null}
   {desktop&&mode!=='day'?null:mode==='month'?<CalendarMonth date={date} events={events} onSelect={setDate}/>:<View style={{flexDirection:'row',gap:4}}>{days.map(d=>{const selected=d===date;return <TouchableOpacity key={d} accessibilityRole="button" accessibilityState={{selected}} onPress={()=>{setDate(d);setMode('day');}} style={{flex:1,minWidth:0,alignItems:'center',paddingVertical:8,borderRadius:10,backgroundColor:selected?colors.accent:colors.surface}}><Text variant="caption" color={selected?'inverse':'secondary'}>{new Date(d+'T12:00:00').toLocaleDateString('ru-RU',{weekday:'short'})}</Text><Text weight="bold" color={selected?'inverse':'primary'}>{Number(d.slice(-2))}</Text><Text variant="caption" color={selected?'inverse':'accent'}>{eventsOnDay(events,d).length?String(eventsOnDay(events,d).length):' '}</Text></TouchableOpacity>;})}</View>}
   <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:6,flexWrap:'wrap'}}>
    <Button size="sm" variant="ghost" title={jumpOpen?'Закрыть выбор даты':'К дате'} leftIcon={<MaterialCommunityIcons name="calendar-search" size={19} color={colors.accent}/>} onPress={()=>setJumpOpen(v=>!v)}/>
    {mode==='day'?<Button size="sm" variant="secondary" title={timeline?'Список занятий':'Временная сетка'} onPress={()=>setTimeline(v=>!v)}/>:null}
   </View>

  </View>
  {desktop&&mode!=='day'&&!loading&&!error?<DesktopCalendar days={days} date={date} today={today} month={mode==='month'} events={events} onSelect={d=>{setDate(d);setMode('day');}} onAdd={d=>setForm({initial:blank(d)})} onEvent={e=>setForm({initial:{...e,clientIds:[...e.clientIds]},editing:e})}/>:mode==='day'&&timeline&&!loading&&!error?<DailyTimeline date={date} events={eventsOnDay(events,date)} onSelect={e=>setForm({initial:{...e,clientIds:[...e.clientIds]},editing:e})}/>:<ScrollView contentContainerStyle={{padding:spacing.md,gap:spacing.lg,width:'100%',maxWidth:desktop?1100:undefined,alignSelf:'center'}}>{loading?<Text color="secondary">Загрузка…</Text>:error?<><Text color="error">Не удалось загрузить расписание</Text><Button title="Повторить" onPress={()=>void refresh()}/></>:mode==='week'?days.map(renderDay):renderDay(date)}</ScrollView>}
  {form&&<EventForm initial={form.initial} editing={form.editing} onClose={()=>setForm(null)} onSaved={refresh}/>}
 </SafeAreaView>;
}
