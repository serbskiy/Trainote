import React,{useState} from 'react';
import {View,ScrollView,TouchableOpacity,Modal,KeyboardAvoidingView,Platform} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useTheme} from '@/hooks/useTheme';
import {useClients} from '@/hooks/useClients';
import {useSchedule} from '@/hooks/useSchedule';
import {saveSchedule,type ScheduleEvent} from '@/db/schedule';
import {localDateKey,sessionCount} from '@/utils/calendarDate';
import {EVENT_KINDS,EVENT_STATUSES,validateEvent,overlaps,endTime,type EventDraft,type EventKind,type EventStatus} from '@/utils/schedule';
import {Text} from '@/components/Text';
import {HelpButton} from '@/components/HelpButton';
import {TourAnchor} from '@/components/GuidedTour';
import {Button} from '@/components/Button';
import {Input} from '@/components/Input';
import {MaterialCommunityIcons} from '@expo/vector-icons';

function shift(date:string,days:number){const d=new Date(date+'T12:00:00');d.setDate(d.getDate()+days);return localDateKey(d);}
function monday(date:string){return shift(date,-((new Date(date+'T12:00:00').getDay()+6)%7));}
function pretty(date:string){return new Date(date+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'long'});}
function blank(date:string):EventDraft{return {title:'',kind:'personal',date,time:'10:00',duration:60,notes:'',status:'scheduled',clientIds:[]};}
function EventForm({initial,editing,onClose,onSaved}:{initial:EventDraft;editing?:ScheduleEvent;onClose:()=>void;onSaved:()=>Promise<void>}){
 const {colors,spacing}=useTheme();
 const {clients,loading,error}=useClients();
 const [draft,setDraft]=useState(initial),[duration,setDuration]=useState(String(initial.duration));
 const [saving,setSaving]=useState(false),[problem,setProblem]=useState('');
 const people=[...clients,...(editing?.participants??[]).filter(p=>!clients.some(c=>c.id===p.id))];
 const chooseKind=(kind:EventKind)=>setDraft(old=>({...old,kind,clientIds:['personal_task','own_workout','study','routine','duty'].includes(kind)?[]:kind==='personal'||kind==='intro'?old.clientIds.slice(0,1):kind==='split'?old.clientIds.slice(0,2):old.clientIds}));
 const toggle=(id:string)=>setDraft(old=>({...old,clientIds:old.clientIds.includes(id)?old.clientIds.filter(x=>x!==id):old.kind==='personal'||old.kind==='intro'?[id]:old.kind==='split'?[...old.clientIds,id].slice(-2):[...old.clientIds,id]}));
 const save=async()=>{
  if(saving)return;
  const next={...draft,title:draft.title.trim()||EVENT_KINDS[draft.kind],duration:Number(duration)};
  const issue=validateEvent(next);if(issue){setProblem(issue);return;}
  setSaving(true);setProblem('');
  try{await saveSchedule(next,editing?.id);await onSaved();onClose();}
  catch(e){setProblem(e instanceof Error?e.message:'Не удалось сохранить');}finally{setSaving(false);}
 };
 const chip=(label:string,selected:boolean,press:()=>void,key=label)=><TouchableOpacity key={key} accessibilityRole="button" accessibilityState={{selected}} onPress={press} style={{paddingHorizontal:12,paddingVertical:9,borderRadius:12,backgroundColor:selected?colors.accent:colors.surface,borderWidth:1,borderColor:selected?colors.accent:colors.border}}><Text color={selected?'inverse':'primary'} variant="bodySmall">{label}</Text></TouchableOpacity>;
 return <Modal visible animationType="slide" onRequestClose={()=>{if(!saving)onClose();}}>
  <SafeAreaView style={{flex:1,backgroundColor:colors.background}}>
   <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}>
    <View style={{padding:spacing.md,flexDirection:'row',alignItems:'center',gap:8}}>
     <Text variant="h2" style={{flex:1,minWidth:0}}>{editing?'Редактировать':'Новое событие'}</Text>
     <Button title="Закрыть" size="sm" variant="ghost" disabled={saving} onPress={onClose}/>
    </View>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:spacing.md,gap:spacing.md}}>
     <View style={{flexDirection:'row',alignItems:'center'}}><Text variant="label" style={{flex:1}}>Тип события</Text><HelpButton topic="event"/></View>
     <View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{(Object.keys(EVENT_KINDS) as EventKind[]).map(k=>chip(EVENT_KINDS[k],draft.kind===k,()=>chooseKind(k),k))}</View>
     <Input label="Название (необязательно)" value={draft.title} onChangeText={title=>setDraft(d=>({...d,title}))} placeholder={EVENT_KINDS[draft.kind]}/>
     {!['personal_task','own_workout','study','routine','duty'].includes(draft.kind)&&<View style={{gap:8}}><Text variant="label">Участники</Text>
      {loading?<Text color="secondary">Загрузка…</Text>:error?<Text color="error">Не удалось загрузить подопечных</Text>:people.length===0?<Text color="secondary">Подопечных пока нет. События без участников доступны.</Text>:<View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{people.map(p=>chip(p.name,draft.clientIds.includes(p.id),()=>toggle(p.id),p.id))}</View>}
     </View>}
     <Input label="Дата (ГГГГ-ММ-ДД)" value={draft.date} onChangeText={date=>setDraft(d=>({...d,date}))} autoCapitalize="none"/>
     <Input label="Время (ЧЧ:ММ)" value={draft.time} onChangeText={time=>setDraft(d=>({...d,time}))}/>
     <Input label="Длительность, минут" value={duration} onChangeText={setDuration} keyboardType="number-pad"/>
     <Input label="Заметки" value={draft.notes} onChangeText={notes=>setDraft(d=>({...d,notes}))}/>
     {editing&&<><Text variant="label">Статус</Text><View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{(Object.keys(EVENT_STATUSES) as EventStatus[]).map(s=>chip(EVENT_STATUSES[s],draft.status===s,()=>setDraft(d=>({...d,status:s})),s))}</View></>}
     {problem?<Text color="error">{problem}</Text>:null}
     <Text variant="caption" color="secondary">Пересечения разрешены. Статусы пока меняются вручную.</Text>
    </ScrollView>
    <View style={{padding:spacing.md}}><Button fullWidth title="Сохранить" loading={saving} onPress={()=>void save()}/></View>
   </KeyboardAvoidingView>
  </SafeAreaView>
 </Modal>;
}
export default function CalendarScreen(){
 const {colors,spacing}=useTheme(),today=localDateKey(new Date());
 const [date,setDate]=useState(today),[mode,setMode]=useState<'day'|'week'>('day');
 const [form,setForm]=useState<{initial:EventDraft;editing?:ScheduleEvent}|null>(null);
 const start=monday(date),end=shift(start,6),{events,loading,error,refresh}=useSchedule(start,end);
 const days=Array.from({length:7},(_,i)=>shift(start,i));
 const active=events.filter(e=>e.status!=='cancelled'&&e.status!=='no_show');
 const renderEvent=(e:ScheduleEvent)=>{
  const collision=active.some(a=>a.id===e.id)&&active.some(o=>o.id!==e.id&&overlaps(e,o));
  return <TouchableOpacity key={e.id} accessibilityRole="button" onPress={()=>setForm({initial:{...e,clientIds:[...e.clientIds]},editing:e})} style={{backgroundColor:colors.surface,borderRadius:14,padding:12,gap:4,borderLeftWidth:3,borderLeftColor:e.status==='cancelled'?colors.error:e.status==='completed'?colors.success:e.status==='no_show'?colors.warning:colors.accent}}>
   <View style={{flexDirection:'row',alignItems:'center',gap:8}}><Text variant="labelLarge" style={{flex:1,minWidth:0}}>{e.time} – {endTime(e.time,e.duration)}</Text><Text variant="caption" color="secondary">{EVENT_STATUSES[e.status]}</Text></View>
   <Text weight="semibold">{e.title}</Text><Text variant="caption" color="secondary">{EVENT_KINDS[e.kind]}{e.participants.length?' · '+e.participants.map(p=>p.name).join(', '):''}</Text>
   {collision&&<Text variant="caption" color="warning">Пересечение с другим событием</Text>}
  </TouchableOpacity>;
 };
 const renderDay=(d:string)=>{const list=events.filter(e=>e.date===d);return <View key={d} style={{gap:8}}>
  <View style={{flexDirection:'row',alignItems:'center',gap:8}}><Text variant="h4" style={{flex:1,minWidth:0}}>{pretty(d)}</Text><Text variant="caption" color="secondary">{sessionCount(list.length)}</Text><TouchableOpacity accessibilityRole="button" accessibilityLabel={'Добавить событие '+pretty(d)} onPress={()=>setForm({initial:blank(d)})}><MaterialCommunityIcons name="plus-circle-outline" size={25} color={colors.accent}/></TouchableOpacity></View>
  {list.length?list.map(renderEvent):<Text color="secondary" variant="bodySmall">Нет событий</Text>}
 </View>};
 return <SafeAreaView style={{flex:1,backgroundColor:colors.background}} edges={['top','left','right']}>
  <View style={{padding:spacing.md,gap:12}}>
   <TourAnchor id="calendar" style={{flexDirection:'row',alignItems:'center',gap:4}}><Text variant="h2" style={{flex:1,minWidth:0}}>Календарь</Text><HelpButton topic="calendar"/><Button title="+ Событие" size="sm" onPress={()=>setForm({initial:blank(date)})}/></TourAnchor>
   <View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}><Button title="День" size="sm" variant={mode==='day'?'primary':'secondary'} onPress={()=>setMode('day')}/><Button title="Неделя" size="sm" variant={mode==='week'?'primary':'secondary'} onPress={()=>setMode('week')}/><Button title="Сегодня" size="sm" variant="ghost" onPress={()=>setDate(today)}/></View>
   <View style={{flexDirection:'row',alignItems:'center',gap:8}}>
    <TouchableOpacity accessibilityRole="button" accessibilityLabel="Предыдущая неделя" onPress={()=>setDate(shift(date,-7))}><MaterialCommunityIcons name="chevron-left" size={28} color={colors.textPrimary}/></TouchableOpacity>
    <Text variant="labelLarge" align="center" style={{flex:1,minWidth:0}}>{pretty(start)} – {pretty(end)}</Text>
    <TouchableOpacity accessibilityRole="button" accessibilityLabel="Следующая неделя" onPress={()=>setDate(shift(date,7))}><MaterialCommunityIcons name="chevron-right" size={28} color={colors.textPrimary}/></TouchableOpacity>
   </View>
   <View style={{flexDirection:'row',gap:4}}>{days.map(d=>{const selected=d===date;return <TouchableOpacity key={d} accessibilityRole="button" accessibilityState={{selected}} onPress={()=>{setDate(d);setMode('day');}} style={{flex:1,minWidth:0,alignItems:'center',paddingVertical:8,borderRadius:10,backgroundColor:selected?colors.accent:colors.surface}}><Text variant="caption" color={selected?'inverse':'secondary'}>{new Date(d+'T12:00:00').toLocaleDateString('ru-RU',{weekday:'short'})}</Text><Text weight="bold" color={selected?'inverse':'primary'}>{Number(d.slice(-2))}</Text><Text variant="caption" color={selected?'inverse':'accent'}>{events.some(e=>e.date===d)?'•':' '}</Text></TouchableOpacity>;})}</View>
  </View>
  <ScrollView contentContainerStyle={{padding:spacing.md,gap:spacing.lg}}>{loading?<Text color="secondary">Загрузка…</Text>:error?<><Text color="error">Не удалось загрузить расписание</Text><Button title="Повторить" onPress={()=>void refresh()}/></>:mode==='day'?renderDay(date):days.map(renderDay)}</ScrollView>
  {form&&<EventForm initial={form.initial} editing={form.editing} onClose={()=>setForm(null)} onSaved={refresh}/>}
 </SafeAreaView>;
}
