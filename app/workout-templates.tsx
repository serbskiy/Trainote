import React,{useCallback,useState} from 'react';
import {View,KeyboardAvoidingView,Platform} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useRouter,useLocalSearchParams,useFocusEffect} from 'expo-router';
import {useTheme} from '@/hooks/useTheme';
import {useClients} from '@/hooks/useClients';
import {Text} from '@/components/Text';
import {Button} from '@/components/Button';
import {Input} from '@/components/Input';
import {FormScroll} from '@/components/FormScroll';
import {ExercisePicker} from '@/components/ExercisePicker';
import {getCustomExercises} from '@/db/customExercises';
import type {CatalogExercise} from '@/data/exerciseCatalog';
import {getWorkoutTemplates,saveWorkoutTemplate,copyWorkoutTemplate,deleteWorkoutTemplate,type WorkoutTemplate} from '@/db/workoutTemplates';
import {draftWriteGate} from '@/db/draftWriteGate';
import {rowsFromTemplate} from '@/utils/workoutTemplates';
import {exerciseInput,type ExerciseInput} from '@/utils/journalEntry';
import {LOAD_LABELS,LOAD_UNITS,loadUnit} from '@/utils/loadUnits';
import {Alert} from '@/utils/platformAlert';
export default function TemplatesScreen(){
 const router=useRouter(),{clientId}=useLocalSearchParams<{clientId?:string}>(),{clients,archivedClients,loading:clientsLoading,error:clientsError}=useClients(),{colors,spacing}=useTheme();
 const [scope,setScope]=useState(typeof clientId==='string'?clientId:'');
 const [query,setQuery]=useState(''),[target,setTarget]=useState(''),[copying,setCopying]=useState<WorkoutTemplate|null>(null);
 const [editing,setEditing]=useState<string|null>(null),[name,setName]=useState(''),[rows,setRows]=useState<ExerciseInput[]>([]),[picker,setPicker]=useState<number|null>(null);
 const [custom,setCustom]=useState<CatalogExercise[]>([]),[busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
 const [result,setResult]=useState<{scope:string;rows:WorkoutTemplate[];error:string}|null>(null),[revision,setRevision]=useState(0);
 const [generation]=useState(()=>draftWriteGate.generation());
 const person=[...clients,...archivedClients].find(c=>c.id===scope),active=clients.some(c=>c.id===scope),scoped=result?.scope===scope?result:null;
 const reload=()=>setRevision(n=>n+1);
 useFocusEffect(useCallback(()=>{let alive=true;void getWorkoutTemplates(scope||null).then(rows=>{if(alive)setResult({scope,rows,error:''});},e=>{if(alive)setResult({scope,rows:[],error:e instanceof Error?e.message:'Не удалось загрузить шаблоны'});});void getCustomExercises().then(v=>{if(alive)setCustom(v);},()=>{});return()=>{alive=false;};},[scope,revision]));
 const reset=()=>{setEditing(null);setCopying(null);setPicker(null);setTarget('');setError('');};
 const begin=(t?:WorkoutTemplate)=>{reset();setMessage('');setEditing(t?.id??'new');setName(t?.name??'');setRows(t?rowsFromTemplate(t.rows):[{...exerciseInput(),sets:'3',reps:'10',unit:'kg'}]);};
 const run=async(work:()=>Promise<void>,success:string)=>{if(busy)return;setBusy(true);setError('');setMessage('');try{await work();reset();setMessage(success);reload();}catch(e){setError(e instanceof Error?e.message:'Не удалось выполнить действие');}finally{setBusy(false);}};
 const save=()=>{if(!active||!editing)return;void run(()=>saveWorkoutTemplate(scope,name,rows,editing==='new'?undefined:editing,generation),'Шаблон сохранён');};
 const copy=()=>{if(!copying||!target)return;void run(()=>copyWorkoutTemplate(copying.id,copying.clientId,target,generation),'Независимая копия создана у выбранного подопечного');};
 const change=(i:number,fn:(e:ExerciseInput)=>ExerciseInput)=>setRows(old=>old.map((e,j)=>i===j?fn(e):e));
 const leave=()=>{const back=()=>router.canGoBack()?router.back():router.replace('/(tabs)/clients');if(editing)Alert.alert('Закрыть редактор?','Несохранённые изменения шаблона будут потеряны.',[{text:'Отмена',style:'cancel'},{text:'Закрыть',onPress:back}]);else back();};
 return <SafeAreaView style={{flex:1,backgroundColor:colors.background}}>
 <View style={{padding:spacing.md,flexDirection:'row',alignItems:'center',gap:6}}><Text variant="h3" style={{flex:1,minWidth:0}}>Шаблоны тренировок</Text><Button title="Назад" size="sm" variant="ghost" disabled={busy} onPress={leave}/></View>
 <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}><FormScroll contentContainerStyle={{padding:spacing.md,gap:12}}>
 <Text color="secondary" variant="bodySmall">Программа без фактических весов и личных заметок. Шаблон сам по себе не создаёт тренировку в истории.</Text>
 {clientsError?<Text color="error">Не удалось загрузить подопечных</Text>:clientsLoading?<Text color="secondary">Загрузка подопечных…</Text>:null}
 <Input label="Поиск подопечного" value={query} onChangeText={setQuery} disabled={!!editing||!!copying||busy}/>
 <View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}><Button title="Общие" size="sm" variant={!scope?'primary':'secondary'} disabled={!!editing||!!copying||busy} onPress={()=>{setScope('');setMessage('');}}/>{[...clients,...archivedClients].filter(c=>c.id===scope||c.name.toLocaleLowerCase('ru-RU').includes(query.trim().toLocaleLowerCase('ru-RU'))).map(c=><Button key={c.id} title={c.name+(c.archived?' · архив':'')} size="sm" variant={scope===c.id?'primary':'secondary'} disabled={!!editing||!!copying||busy} onPress={()=>{setScope(c.id);setMessage('');}}/>)}</View>
 <Text variant="h4">{person?.name??(scope?'Подопечный недоступен':'Общие шаблоны')}</Text>
 {active&&!editing&&!copying?<Button title="+ Создать шаблон" onPress={()=>begin()}/>:null}
 {!scope?<Text color="secondary" variant="caption">Старые общие шаблоны доступны для копирования. Для создания нового выберите подопечного.</Text>:null}
 {editing?<View style={{padding:12,gap:10,borderRadius:12,backgroundColor:colors.surface}}>
 <Text variant="h4">{editing==='new'?'Новый шаблон':'Редактирование шаблона'}</Text><Input label="Название шаблона" value={name} onChangeText={setName} disabled={busy}/>
 {rows.map((r,i)=><View key={i} style={{gap:8,borderWidth:1,borderColor:colors.border,borderRadius:10,padding:10}}>
 <Text weight="semibold">Упражнение {i+1}</Text><Input label="Название упражнения" value={r.name} onChangeText={v=>change(i,e=>({...e,name:v,catalogId:undefined}))} disabled={busy}/>
 <Button title="Выбрать из каталога" variant="secondary" size="sm" disabled={busy} onPress={()=>setPicker(p=>p===i?null:i)}/>
 {picker===i?<ExercisePicker custom={custom} onClose={()=>setPicker(null)} onChoose={e=>{change(i,r=>({...r,name:e.name,catalogId:e.id}));setPicker(null);}}/>:null}
 <View style={{flexDirection:'row',flexWrap:'wrap',gap:5}}>{LOAD_UNITS.map(unit=><Button key={unit} title={LOAD_LABELS[unit]} size="sm" variant={loadUnit(r.unit)===unit?'primary':'secondary'} disabled={busy} onPress={()=>change(i,e=>({...e,unit}))}/>)}</View>
 {r.setDetails?<>{r.setDetails.map((s,j)=><Input key={j} label={'Повторы подхода '+(j+1)} value={s.reps} keyboardType="number-pad" disabled={busy} onChangeText={v=>change(i,e=>({...e,setDetails:e.setDetails!.map((x,k)=>k===j?{...x,reps:v}:x)}))}/>)}<Button title="+ Подход" variant="secondary" size="sm" disabled={busy||r.setDetails.length>=100} onPress={()=>change(i,e=>({...e,setDetails:[...e.setDetails!,{load:'',reps:'10'}]}))}/><Button title="Одинаковые подходы" variant="secondary" size="sm" disabled={busy} onPress={()=>change(i,e=>({...e,sets:String(e.setDetails!.length),reps:e.setDetails![0].reps,setDetails:undefined}))}/></>:<><Input label="Подходы" value={r.sets} keyboardType="number-pad" disabled={busy} onChangeText={v=>change(i,e=>({...e,sets:v}))}/><Input label="Повторы" value={r.reps} keyboardType="number-pad" disabled={busy} onChangeText={v=>change(i,e=>({...e,reps:v}))}/><Button title="Разные повторы по подходам" size="sm" variant="secondary" disabled={busy} onPress={()=>{const n=Number(r.sets);if(!Number.isSafeInteger(n)||n<1||n>100){setError('Укажите от 1 до 100 подходов');return;}change(i,e=>({...e,setDetails:Array.from({length:n},()=>({load:'',reps:e.reps}))}));}}/></>}
 <Button title="Убрать упражнение" size="sm" variant="ghost" disabled={busy||rows.length<=1} onPress={()=>{setRows(old=>old.filter((_,j)=>i!==j));setPicker(null);}}/>
 </View>)}
 <Button title="+ Упражнение" variant="secondary" disabled={busy||rows.length>=100} onPress={()=>setRows(old=>[...old,{...exerciseInput(),sets:'3',reps:'10',unit:'kg'}])}/>
 <Button title="Сохранить шаблон" loading={busy} disabled={!active} onPress={save}/><Button title="Отмена" variant="ghost" disabled={busy} onPress={reset}/>
 </View>:null}
 {copying?<View style={{padding:12,gap:8,borderRadius:12,backgroundColor:colors.surface}}><Text variant="h4">Копировать «{copying.name}»</Text><Text color="secondary">Выберите получателя. Исходный шаблон не изменится.</Text><View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}>{clients.filter(c=>c.id!==copying.clientId).map(c=><Button key={c.id} title={c.name} size="sm" disabled={busy} variant={target===c.id?'primary':'secondary'} onPress={()=>setTarget(c.id)}/>)}</View><Button title="Создать копию" loading={busy} disabled={!target} onPress={copy}/><Button title="Отмена" variant="ghost" disabled={busy} onPress={reset}/></View>:null}
 {error?<Text color="error">{error}</Text>:null}{message?<Text color="success">{message}</Text>:null}
 {!editing&&!copying?(!scoped?<Text color="secondary">Загрузка шаблонов…</Text>:scoped.error?<><Text color="error">{scoped.error}</Text><Button title="Повторить" variant="secondary" onPress={reload}/></>:scoped.rows.length?scoped.rows.map(t=><View key={t.id} style={{padding:12,gap:8,borderWidth:1,borderColor:colors.border,borderRadius:12,backgroundColor:colors.surface}}><Text variant="h4">{t.name}</Text><Text color="secondary" variant="caption">{t.clientId===null?'Общий · ':''}{t.rows.length} упражнений</Text>{t.rows.map((r,i)=><Text key={i} variant="bodySmall">{r.name} · {r.individualReps?r.individualReps.join(' / '):r.sets+' × '+r.reps}</Text>)}
 <View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}>{active&&t.clientId===scope?<Button title="Редактировать" size="sm" variant="secondary" disabled={busy} onPress={()=>begin(t)}/>:null}<Button title="Копировать" size="sm" variant="secondary" disabled={busy} onPress={()=>{reset();setMessage('');setCopying(t);}}/>{t.clientId===null&&!scope||t.clientId===scope?<Button title="Удалить" size="sm" variant="ghost" disabled={busy} onPress={()=>Alert.alert('Удалить шаблон?','Копии и записанные тренировки сохранятся.',[{text:'Отмена',style:'cancel'},{text:'Удалить',style:'destructive',onPress:()=>void run(()=>deleteWorkoutTemplate(t.id,t.clientId,generation),'Шаблон удалён')}])}/>:null}</View></View>):<Text color="secondary">Шаблонов пока нет.</Text>):null}
 {active&&!editing&&!copying?<Button title="Записать тренировку" variant="secondary" onPress={()=>router.push({pathname:'/journal-edit',params:{clientId:scope}})}/>:null}
 </FormScroll></KeyboardAvoidingView></SafeAreaView>;
}
