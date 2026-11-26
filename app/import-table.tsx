import {FormScroll} from '@/components/FormScroll';
import React,{useState} from 'react';
import {View,TextInput,TouchableOpacity,KeyboardAvoidingView,Platform,Keyboard} from 'react-native';
import {Alert} from '@/utils/platformAlert';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useRouter} from 'expo-router';
import {useTheme} from '@/hooks/useTheme';
import {useClients} from '@/hooks/useClients';
import {Text} from '@/components/Text';
import {HelpButton} from '@/components/HelpButton';
import {Button} from '@/components/Button';
import {Input} from '@/components/Input';
import {calendarRows} from '@/utils/calendarImport';
import type {WorkbookSheet} from '@/utils/workbookImport';
import {pickImportFile,pickWorkbook} from '@/utils/importFiles';
import {parseRecords,parseWeek,type ImportMode,type ImportRow,type Prepared,type EventInput} from '@/utils/importData';
import {EVENT_KINDS} from '@/utils/schedule';
import {previewImport,commitImport} from '@/db/importData';
import {shiftLocalDate} from '@/utils/calendarViews';
import {localDateKey} from '@/utils/calendarDate';
import {detectTableMode,googleSheetCsvUrl,sheetResponseProblem} from '@/utils/tableLink';
const modes:Record<ImportMode,string>={clients:'Подопечные',events:'События',week:'Неделя'};
export default function ImportDataScreen(){
 const {colors,spacing}=useTheme(),router=useRouter(),{refresh:refreshClients}=useClients();
 const [mode,setMode]=useState<ImportMode|null>(null);
 const [source,setSource]=useState(''),[link,setLink]=useState('');
 const [sheets,setSheets]=useState<WorkbookSheet[]>([]),[sheetName,setSheetName]=useState(''),[calendarWarnings,setCalendarWarnings]=useState<string[]>([]);
 const [calendarFrom,setCalendarFrom]=useState(()=>localDateKey(new Date())),[calendarTo,setCalendarTo]=useState(()=>shiftLocalDate(localDateKey(new Date()),90));
 const [manual,setManual]=useState(false);
 const [monday,setMonday]=useState(()=>{const d=new Date();d.setDate(d.getDate()-((d.getDay()+6)%7));return localDateKey(d);});
 const [rows,setRows]=useState<ImportRow[]>([]),[preview,setPreview]=useState<Prepared[]>([]),[excluded,setExcluded]=useState<string[]>([]);
 const [editing,setEditing]=useState<ImportRow|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[result,setResult]=useState('');
 const reset=()=>{setRows([]);setPreview([]);setExcluded([]);setEditing(null);setError('');setResult('');};
 const review=async(next:ImportRow[],selected=mode)=>{if(!selected)throw new Error('Тип таблицы не определён');const p=await previewImport(next,selected);setRows(next);setPreview(p);};
 const start=async()=>{if(busy)return;setBusy(true);reset();try{const selected=detectTableMode(source);setMode(selected);if(selected==='week'&&mode!=='week'){setResult('Найдена недельная сетка. Укажите дату понедельника и повторите просмотр.');return;}const next=selected==='week'?parseWeek(source,monday):parseRecords(source,selected);if(!next.length)throw new Error('Нет строк для импорта');await review(next,selected);}catch(e){setError(e instanceof Error?e.message:'Ошибка чтения');}finally{setBusy(false);}};
 const selectSheet=(sheet:WorkbookSheet)=>{reset();setCalendarWarnings([]);setSheetName(sheet.name);setSource(sheet.csv);setManual(true);setMode(null);setResult('Лист: '+sheet.name+'. Проверьте предварительный просмотр.');};
 const selectExcel=async()=>{if(busy)return;Keyboard.dismiss();setBusy(true);try{const file=await pickWorkbook();if(!file)return;if(!file.sheets.length)throw Error('В книге нет непустых листов');setSheets(file.sheets);setLink('');selectSheet(file.sheets[0]);}catch(e){setError(e instanceof Error?e.message:'Не удалось прочитать Excel');}finally{setBusy(false);}};
 const selectCalendar=async()=>{if(busy)return;Keyboard.dismiss();setBusy(true);try{const file=await pickImportFile('calendar');if(!file)return;const data=calendarRows(file.text,{from:calendarFrom,to:calendarTo});reset();setSheets([]);setSheetName('');setLink('');setSource('');setManual(false);setMode('events');setCalendarWarnings(data.warnings);await review(data.rows,'events');setResult('Загружено событий: '+data.rows.length+'. Уточните категории и участников.');}catch(e){setError(e instanceof Error?e.message:'Не удалось прочитать календарь');}finally{setBusy(false);}};
 const selectFile=async()=>{if(busy)return;Keyboard.dismiss();setBusy(true);try{const file=await pickImportFile('table');if(!file)return;reset();setSheets([]);setSheetName('');setCalendarWarnings([]);setLink('');setSource(file.text);setManual(true);setMode(null);setResult('Загружен файл: '+file.name+'. Проверьте предварительный просмотр.');}catch(e){setError(e instanceof Error?e.message:'Не удалось прочитать файл');}finally{setBusy(false);}};
 const download=async()=>{if(busy)return;Keyboard.dismiss();setBusy(true);reset();setSheets([]);setSheetName('');setCalendarWarnings([]);setSource('');setMode(null);const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),20000);try{const url=googleSheetCsvUrl(link);let response:Response;try{response=await fetch(url,{signal:controller.signal,credentials:'omit'});}catch{throw Error(controller.signal.aborted?'Google не ответил вовремя.':'Не удалось связаться с Google. В браузере возможна блокировка запроса. Доступ не определён.');}const length=Number(response.headers.get('content-length'));if(length>500000)throw Error('Таблица слишком большая');const body=await response.text();const problem=sheetResponseProblem(response.status,response.headers.get('content-type')??'',response.url,body);if(problem)throw Error(problem);if(body.length>300000)throw Error('Таблица слишком большая');setSource(body);try{const selected=detectTableMode(body);setMode(selected);setResult('Доступ есть. Таблица загружена: '+modes[selected]+'. Проверьте перед импортом.');}catch(e){setManual(true);throw Error('Доступ есть, но структура не распознана. '+(e instanceof Error?e.message:''));}}catch(e){setError(e instanceof Error?e.message:'Не удалось загрузить таблицу');}finally{clearTimeout(timer);setBusy(false);}};
 const saveEdit=async(series=false)=>{if(!editing||busy)return;setBusy(true);setError('');try{const current=editing.data as EventInput;await review(rows.map(r=>r.id===editing.id?editing:series&&editing.seriesKey&&r.seriesKey===editing.seriesKey?{...r,data:{...(r.data as EventInput),kind:current.kind,participants:current.participants}}:r));setEditing(null);}catch(e){setError(e instanceof Error?e.message:'Ошибка проверки');}finally{setBusy(false);}};
 const ready=preview.filter(p=>p.state==='ready'&&!excluded.includes(p.row.id));
 const conflictCount=ready.filter(p=>p.conflict).length;
 const execute=async()=>{if(busy||!ready.length||!mode)return;setBusy(true);setError('');try{const count=await commitImport(ready.map(p=>p.row),mode,conflictCount>0);if(mode==='clients')await refreshClients();setResult('Импортировано: '+count);setRows([]);setPreview([]);setExcluded([]);setSource('');setSheets([]);setSheetName('');setCalendarWarnings([]);}catch(e){setError(e instanceof Error?e.message:'Ошибка импорта');try{await review(rows);}catch{/* keep previous preview */}}finally{setBusy(false);}};
 const change=(key:string,value:string)=>setEditing(old=>old?{...old,data:{...old.data,[key]:value}}:null);
 const chip=(label:string,selected:boolean,onPress:()=>void)=><TouchableOpacity key={label} disabled={busy} accessibilityRole="button" accessibilityState={{selected}} onPress={onPress} style={{padding:10,borderRadius:10,backgroundColor:selected?colors.accent:colors.surface}}><Text variant="bodySmall" color={selected?'inverse':'primary'}>{label}</Text></TouchableOpacity>;
 const fields=mode==='clients'?['name','phone','telegram','email','goal','notes']:['title','date','time','duration','kind','participants','status','notes'];
 const labels:Record<string,string>={name:'Имя',phone:'Телефон',telegram:'Telegram',email:'Почта',goal:'Цель',notes:'Заметки',title:'Название',date:'Дата ГГГГ-ММ-ДД',time:'Начало ЧЧ:ММ',duration:'Минуты',kind:'Категория',participants:'Участники (через |)',status:'Статус'};
 return <SafeAreaView style={{flex:1,backgroundColor:colors.background}}>
  <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}>
   <View style={{padding:spacing.md,flexDirection:'row',alignItems:'center',gap:8}}><Text variant="h2" style={{flex:1,minWidth:0}}>Импорт таблицы</Text><HelpButton topic="table"/><Button size="sm" variant="ghost" title="Назад" disabled={busy} onPress={()=>router.back()}/></View>
   <FormScroll keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:spacing.md,gap:spacing.md}}>
    {!editing?<><Text color="secondary">Вставьте ссылку на Google Таблицу. Загружается выбранный лист; данные сохраняются только после подтверждения.</Text>
     <Input label="Ссылка на таблицу" value={link} disabled={busy} autoCorrect={false} autoCapitalize="none" onChangeText={v=>{setLink(v);reset();setSheets([]);setSheetName('');setCalendarWarnings([]);setSource('');setMode(null);}} placeholder="https://docs.google.com/spreadsheets/..."/>
     <Button title="Загрузить таблицу" loading={busy} disabled={!link.trim()} onPress={()=>void download()}/>
     <Text variant="caption" color="secondary">Закрытые таблицы пока не поддерживают вход через Google. Не открывайте доступ к персональным данным. Используйте копирование ячеек.</Text>
     <Button title="Выбрать Excel XLSX" variant="secondary" disabled={busy} onPress={()=>void selectExcel()}/>
     {sheets.length>0?<View style={{gap:6}}><Text variant="label">Лист Excel</Text><View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}>{sheets.map(sheet=>chip(sheet.name,sheetName===sheet.name,()=>selectSheet(sheet)))}</View></View>:null}
     <Text variant="label">Период повторов календаря ICS</Text><Input label="С даты" value={calendarFrom} onChangeText={v=>{setCalendarFrom(v);reset();setCalendarWarnings([]);}} disabled={busy}/><Input label="По дату" value={calendarTo} onChangeText={v=>{setCalendarTo(v);reset();setCalendarWarnings([]);}} disabled={busy}/><Text variant="caption" color="secondary">Повторы разворачиваются только в выбранном периоде (до года). Одиночные события сохраняют исходные даты. Изменения уже импортированных событий не применяются автоматически.</Text>
     <Button title="Выбрать календарь ICS" variant="secondary" disabled={busy} onPress={()=>void selectCalendar()}/>
     {calendarWarnings.length>0?<View style={{gap:4}}><Text color="warning">Предупреждений: {calendarWarnings.length}</Text>{calendarWarnings.slice(0,10).map((w,i)=><Text key={i} variant="caption" color="warning">{w}</Text>)}{calendarWarnings.length>10?<Text variant="caption" color="warning">И ещё {calendarWarnings.length-10}.</Text>:null}</View>:null}
     <Button title="Выбрать CSV / TSV / TXT" variant="secondary" disabled={busy} onPress={()=>void selectFile()}/>
     <Button variant="ghost" size="sm" title={manual?'Скрыть ручную вставку':'Вставить ячейки вместо ссылки'} disabled={busy} onPress={()=>setManual(v=>!v)}/>
     {mode&&<Text color="accent" variant="label">Распознано: {modes[mode]}</Text>}
     {mode==='week'&&<><View style={{flexDirection:'row',alignItems:'center'}}><Text style={{flex:1}} color="secondary">Настройка недели</Text><HelpButton topic="week"/></View><Input label="Дата понедельника" value={monday} onChangeText={v=>{setMonday(v);reset();}}/><Text variant="caption" color="secondary">Вставляйте одну неделю. Неизвестные длительности и категории нужно уточнить; названия клиентов должны совпадать с карточками.</Text></>}
     {manual&&<TextInput multiline editable={!busy} value={source} onChangeText={v=>{setSource(v);setMode(null);setCalendarWarnings([]);setSheetName('');reset();}} placeholder="Вставьте ячейки или CSV" placeholderTextColor={colors.textTertiary} autoCorrect={false} autoCapitalize="none" style={{minHeight:140,maxHeight:220,textAlignVertical:'top',padding:12,borderWidth:1,borderColor:colors.border,borderRadius:12,backgroundColor:colors.surface,color:colors.textPrimary}}/>}
     <Button title="Предварительный просмотр" disabled={!source.trim()} loading={busy} onPress={()=>{Keyboard.dismiss();void start();}}/>
     {preview.length>0&&<><View style={{flexDirection:'row',alignItems:'center'}}><Text variant="h4" style={{flex:1}}>Готово {ready.length} из {preview.length}</Text><HelpButton topic="preview"/></View><Text color="secondary" variant="caption">Дубликаты и ошибки не импортируются. Нажмите «Уточнить», чтобы исправить строку.</Text>
     {preview.map(p=>{const included=!excluded.includes(p.row.id);const d=p.row.data;const name='name' in d?d.name:d.title;return <View key={p.row.id} style={{backgroundColor:colors.surface,borderRadius:12,padding:12,gap:6}}>
      <Text weight="semibold">{name||'Без названия'}</Text><Text variant="caption" color="secondary">{p.row.source}{'date' in d?' · '+d.date+' '+d.time+' · '+(d.duration||'?')+' мин':''}</Text>
      <Text variant="caption" color={p.state==='ready'?(p.conflict?'warning':'success'):p.state==='duplicate'?'warning':'error'}>{included?p.message:'Исключено'}</Text>
      <View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}><Button size="sm" variant="secondary" title="Уточнить" disabled={busy} onPress={()=>setEditing(p.row)}/><Button size="sm" variant="ghost" title={included?'Исключить':'Включить'} disabled={busy} onPress={()=>setExcluded(old=>included?[...old,p.row.id]:old.filter(id=>id!==p.row.id))}/></View>
     </View>;})}
     <Button title={'Импортировать '+ready.length} disabled={!ready.length} loading={busy} onPress={()=>Alert.alert('Подтвердить импорт?', 'Будет добавлено записей: '+ready.length+'. Остальные строки пропускаются.'+(conflictCount?' Пересечения: '+conflictCount+'. Проверьте, что они допустимы.':''),[{text:'Отмена',style:'cancel'},{text:'Импортировать',onPress:()=>void execute()}])}/></>}
    </>:<><Text variant="h4">Уточнение строки</Text>{fields.map(k=>k==='kind'?<View key={k} style={{gap:6}}><Text color="secondary" variant="label">Категория</Text><View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{Object.entries(EVENT_KINDS).map(([value,label])=>chip(label,(editing.data as EventInput).kind===value|| (editing.data as EventInput).kind===label,()=>change('kind',value)))}</View></View>:<Input key={k} label={labels[k]} value={(editing.data as unknown as Record<string,string>)[k]??''} onChangeText={v=>change(k,v)}/>)}
     <Button title="Проверить исправление" loading={busy} onPress={()=>void saveEdit()}/>{editing.seriesKey?<Button title="Применить категорию и участников ко всей серии" variant="secondary" disabled={busy} onPress={()=>Alert.alert('Уточнить всю серию?','Категория и участники будут заменены у всех повторов этой серии. Даты, время и статусы остальных событий не изменятся.',[{text:'Отмена',style:'cancel'},{text:'Применить',onPress:()=>void saveEdit(true)}])}/>:null}<Button title="Отмена" disabled={busy} variant="ghost" onPress={()=>setEditing(null)}/></>}
    {error?<Text color="error">{error}</Text>:null}{result?<Text color="success">{result}</Text>:null}
   </FormScroll>
  </KeyboardAvoidingView>
 </SafeAreaView>;
}
