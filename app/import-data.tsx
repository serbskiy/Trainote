import React,{useState} from 'react';
import {View,ScrollView,TextInput,TouchableOpacity,Alert,KeyboardAvoidingView,Platform,Keyboard} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useRouter} from 'expo-router';
import {useTheme} from '@/hooks/useTheme';
import {useClients} from '@/hooks/useClients';
import {Text} from '@/components/Text';
import {Button} from '@/components/Button';
import {Input} from '@/components/Input';
import {parseRecords,parseWeek,type ImportMode,type ImportRow,type Prepared,type EventInput} from '@/utils/importData';
import {EVENT_KINDS} from '@/utils/schedule';
import {previewImport,commitImport} from '@/db/importData';
import {localDateKey} from '@/utils/calendarDate';
const modes:Record<ImportMode,string>={clients:'Подопечные',events:'События',week:'Неделя'};
const sample:Record<ImportMode,string>={clients:'name;phone;telegram;email;goal;notes',events:'title;date;time;duration;kind;participants;status;notes',week:'Скопируйте недельную сетку вместе со строкой «ДЕНЬ / ВРЕМЯ».'};
export default function ImportDataScreen(){
 const {colors,spacing}=useTheme(),router=useRouter(),{refresh:refreshClients}=useClients();
 const [mode,setMode]=useState<ImportMode>('clients');
 const [drafts,setDrafts]=useState<Record<ImportMode,string>>({clients:'',events:'',week:''});
 const source=drafts[mode];
 const setSource=(value:string)=>setDrafts(old=>({...old,[mode]:value}));
 const [monday,setMonday]=useState(()=>{const d=new Date();d.setDate(d.getDate()-((d.getDay()+6)%7));return localDateKey(d);});
 const [rows,setRows]=useState<ImportRow[]>([]),[preview,setPreview]=useState<Prepared[]>([]),[excluded,setExcluded]=useState<string[]>([]);
 const [editing,setEditing]=useState<ImportRow|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[result,setResult]=useState('');
 const reset=()=>{setRows([]);setPreview([]);setExcluded([]);setEditing(null);setError('');setResult('');};
 const review=async(next:ImportRow[])=>{const p=await previewImport(next,mode);setRows(next);setPreview(p);};
 const start=async()=>{if(busy)return;setBusy(true);reset();try{const next=mode==='week'?parseWeek(source,monday):parseRecords(source,mode);if(!next.length)throw new Error('Нет строк для импорта');await review(next);}catch(e){setError(e instanceof Error?e.message:'Ошибка чтения');}finally{setBusy(false);}};
 const saveEdit=async()=>{if(!editing||busy)return;setBusy(true);setError('');try{await review(rows.map(r=>r.id===editing.id?editing:r));setEditing(null);}catch(e){setError(e instanceof Error?e.message:'Ошибка проверки');}finally{setBusy(false);}};
 const ready=preview.filter(p=>p.state==='ready'&&!excluded.includes(p.row.id));
 const execute=async()=>{if(busy||!ready.length)return;setBusy(true);setError('');try{const count=await commitImport(ready.map(p=>p.row),mode);if(mode==='clients')await refreshClients();setResult('Импортировано: '+count);setRows([]);setPreview([]);setExcluded([]);setSource('');}catch(e){setError(e instanceof Error?e.message:'Ошибка импорта');try{await review(rows);}catch{/* keep previous preview */}}finally{setBusy(false);}};
 const change=(key:string,value:string)=>setEditing(old=>old?{...old,data:{...old.data,[key]:value}}:null);
 const chip=(label:string,selected:boolean,onPress:()=>void)=><TouchableOpacity key={label} disabled={busy} accessibilityRole="button" accessibilityState={{selected}} onPress={onPress} style={{padding:10,borderRadius:10,backgroundColor:selected?colors.accent:colors.surface}}><Text variant="bodySmall" color={selected?'inverse':'primary'}>{label}</Text></TouchableOpacity>;
 const fields=mode==='clients'?['name','phone','telegram','email','goal','notes']:['title','date','time','duration','kind','participants','status','notes'];
 const labels:Record<string,string>={name:'Имя',phone:'Телефон',telegram:'Telegram',email:'Почта',goal:'Цель',notes:'Заметки',title:'Название',date:'Дата ГГГГ-ММ-ДД',time:'Начало ЧЧ:ММ',duration:'Минуты',kind:'Категория',participants:'Участники (через |)',status:'Статус'};
 return <SafeAreaView style={{flex:1,backgroundColor:colors.background}}>
  <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}>
   <View style={{padding:spacing.md,flexDirection:'row',alignItems:'center',gap:8}}><Text variant="h2" style={{flex:1,minWidth:0}}>Импорт данных</Text><Button size="sm" variant="ghost" title="Назад" disabled={busy} onPress={()=>router.back()}/></View>
   <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:spacing.md,gap:spacing.md}}>
    {!editing?<><Text color="secondary">Вставьте CSV или скопированные ячейки таблицы. Всё обрабатывается на устройстве.</Text>
     <View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{(Object.keys(modes) as ImportMode[]).map(m=>chip(modes[m],mode===m,()=>{if(m!==mode){Keyboard.dismiss();setMode(m);reset();}}))}</View>
     <Button size="sm" variant="outline" title="Импорт тренировок из заметки" disabled={busy} onPress={()=>{Keyboard.dismiss();router.push('/training-notes');}}/>
     <Text variant="caption" color="secondary">{sample[mode]}</Text>
     {mode==='week'&&<><Input label="Дата понедельника" value={monday} onChangeText={v=>{setMonday(v);reset();}}/><Text variant="caption" color="secondary">Вставляйте одну неделю. Неизвестные длительности и категории нужно уточнить; названия клиентов должны совпадать с карточками.</Text></>}
     <TextInput key={mode} multiline editable={!busy} value={source} onChangeText={v=>{setSource(v);reset();}} placeholder="Вставьте данные сюда" placeholderTextColor={colors.textTertiary} autoCorrect={false} autoCapitalize="none" style={{minHeight:140,maxHeight:220,textAlignVertical:'top',padding:12,borderWidth:1,borderColor:colors.border,borderRadius:12,backgroundColor:colors.surface,color:colors.textPrimary}}/>
     <Button title="Предварительный просмотр" loading={busy} onPress={()=>{Keyboard.dismiss();void start();}}/>
     {preview.length>0&&<><Text variant="h4">Готово {ready.length} из {preview.length}</Text><Text color="secondary" variant="caption">Дубликаты и ошибки не импортируются. Нажмите «Уточнить», чтобы исправить строку.</Text>
     {preview.map(p=>{const included=!excluded.includes(p.row.id);const d=p.row.data;const name='name' in d?d.name:d.title;return <View key={p.row.id} style={{backgroundColor:colors.surface,borderRadius:12,padding:12,gap:6}}>
      <Text weight="semibold">{name||'Без названия'}</Text><Text variant="caption" color="secondary">{p.row.source}{'date' in d?' · '+d.date+' '+d.time+' · '+(d.duration||'?')+' мин':''}</Text>
      <Text variant="caption" color={p.state==='ready'?'success':p.state==='duplicate'?'warning':'error'}>{included?p.message:'Исключено'}</Text>
      <View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}><Button size="sm" variant="secondary" title="Уточнить" disabled={busy} onPress={()=>setEditing(p.row)}/><Button size="sm" variant="ghost" title={included?'Исключить':'Включить'} disabled={busy} onPress={()=>setExcluded(old=>included?[...old,p.row.id]:old.filter(id=>id!==p.row.id))}/></View>
     </View>;})}
     <Button title={'Импортировать '+ready.length} disabled={!ready.length} loading={busy} onPress={()=>Alert.alert('Подтвердить импорт?', 'Будет добавлено записей: '+ready.length+'. Остальные строки пропускаются.',[{text:'Отмена',style:'cancel'},{text:'Импортировать',onPress:()=>void execute()}])}/></>}
    </>:<><Text variant="h4">Уточнение строки</Text>{fields.map(k=>k==='kind'?<View key={k} style={{gap:6}}><Text color="secondary" variant="label">Категория</Text><View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{Object.entries(EVENT_KINDS).map(([value,label])=>chip(label,(editing.data as EventInput).kind===value|| (editing.data as EventInput).kind===label,()=>change('kind',value)))}</View></View>:<Input key={k} label={labels[k]} value={(editing.data as unknown as Record<string,string>)[k]??''} onChangeText={v=>change(k,v)}/>)}
     <Button title="Проверить исправление" loading={busy} onPress={()=>void saveEdit()}/><Button title="Отмена" disabled={busy} variant="ghost" onPress={()=>setEditing(null)}/></>}
    {error?<Text color="error">{error}</Text>:null}{result?<Text color="success">{result}</Text>:null}
   </ScrollView>
  </KeyboardAvoidingView>
 </SafeAreaView>;
}
