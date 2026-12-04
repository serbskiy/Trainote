import React,{useState} from 'react';
import {View,TouchableOpacity} from 'react-native';
import {useTheme} from '@/hooks/useTheme';
import {Input} from '@/components/Input';
import {Text} from '@/components/Text';
import {Button} from '@/components/Button';
import {Alert} from '@/utils/platformAlert';
import {EXERCISE_GROUPS,EQUIPMENT_FILTERS,searchExercises,originalExerciseName,type EquipmentFilter} from '@/utils/exerciseSearch';
import {getCustomExercises,saveCustomExercise,deleteCustomExercise} from '@/db/customExercises';
import type {CatalogExercise} from '@/data/exerciseCatalog';
export function ExercisePicker({onChoose,onClose,custom=[],onCustomChange}:{onChoose?:(exercise:CatalogExercise)=>void;onClose:()=>void;custom?:CatalogExercise[];onCustomChange?:(items:CatalogExercise[])=>void}){
 const {colors}=useTheme(),[query,setQuery]=useState(''),[group,setGroup]=useState('Все'),[limit,setLimit]=useState(20);
 const [equipment,setEquipment]=useState<EquipmentFilter>('Любое');
 const [onlyCustom,setOnlyCustom]=useState(false),[editing,setEditing]=useState<string|null>(null),[name,setName]=useState(''),[muscle,setMuscle]=useState('Ноги и ягодицы'),[aliases,setAliases]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const customIds=new Set(custom.map(e=>e.id));
 const rows=searchExercises(query,group,custom,equipment).filter(e=>!onlyCustom||customIds.has(e.id));
 const begin=(e?:CatalogExercise)=>{setEditing(e?.id??'new');setName(e?.name??query);setMuscle(e?.group??(group==='Все'?'Ноги и ягодицы':group));setAliases(e?.aliases.join(', ')??'');setError('');};
 const refresh=async()=>{onCustomChange?.(await getCustomExercises());};
 const save=async()=>{if(busy||!editing)return;setBusy(true);setError('');try{await saveCustomExercise(name,muscle,aliases,editing==='new'?undefined:editing);await refresh();setEditing(null);setOnlyCustom(true);setGroup('Все');setEquipment('Любое');setQuery('');setLimit(20);}catch(e){setError(e instanceof Error?e.message:'Не удалось сохранить упражнение');}finally{setBusy(false);}};
 const remove=(e:CatalogExercise)=>Alert.alert('Удалить упражнение из каталога?','Существующие тренировки сохранятся.',[{text:'Отмена',style:'cancel'},{text:'Удалить',style:'destructive',onPress:async()=>{setBusy(true);try{await deleteCustomExercise(e.id);await refresh();}catch(err){setError(err instanceof Error?err.message:'Не удалось удалить');}finally{setBusy(false);}}}]);
 const chip=(g:string,selected:boolean,action:()=>void)=><TouchableOpacity key={g} accessibilityRole="button" accessibilityState={{selected}} disabled={busy} onPress={action} style={{padding:8,borderRadius:8,backgroundColor:selected?colors.accent:colors.surfaceElevated}}><Text variant="caption" color={selected?'inverse':'primary'}>{g}</Text></TouchableOpacity>;
 return <View style={{padding:10,borderWidth:1,borderColor:colors.border,borderRadius:12,gap:8}}>
  <View style={{flexDirection:'row',alignItems:'center',gap:6}}><Text variant="label" style={{flex:1}}>Каталог упражнений</Text><Button title="Закрыть" variant="ghost" size="sm" disabled={busy} onPress={onClose}/></View>
  {editing!==null?<><Input label="Название упражнения" value={name} onChangeText={setName}/><Text variant="label">Группа мышц</Text><View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}>{EXERCISE_GROUPS.filter(g=>g!=='Все').map(g=>chip(g,g===muscle,()=>setMuscle(g)))}</View><Input label="Синонимы через запятую" value={aliases} onChangeText={setAliases}/><Button title="Сохранить упражнение" loading={busy} onPress={()=>void save()}/><Button title="Отмена" variant="ghost" disabled={busy} onPress={()=>setEditing(null)}/></>:<>
  <Input label="Поиск" value={query} onChangeText={v=>{setQuery(v);setLimit(20);}} placeholder="Например, румынка или платформа"/>
  <View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}>{chip('Все упражнения',!onlyCustom,()=>{setOnlyCustom(false);setLimit(20);})}{chip('Мои упражнения',onlyCustom,()=>{setOnlyCustom(true);setLimit(20);})}</View>
  <View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}>{EXERCISE_GROUPS.map(g=>chip(g,g===group,()=>{setGroup(g);setLimit(20);}))}</View>
  <Text variant="label">Оборудование</Text><View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}>{EQUIPMENT_FILTERS.map(v=>chip(v,v===equipment,()=>{setEquipment(v);setLimit(20);}))}</View>
  <Text color="secondary" variant="caption">Найдено: {rows.length}. Поиск по русским и английским названиям. Для части упражнений оборудование не указано.</Text>
  {onCustomChange?<Button title="+ Своё упражнение" size="sm" variant="secondary" disabled={busy} onPress={()=>begin()}/>:null}
  {rows.slice(0,limit).map(e=><View key={e.id} style={{padding:8,borderBottomWidth:1,borderColor:colors.border,gap:4}}>{onChoose?<TouchableOpacity accessibilityRole="button" onPress={()=>onChoose(e)} disabled={busy}><Text>{e.name}</Text><Text color="secondary" variant="caption">{e.group}{customIds.has(e.id)?' · Своё':''}{originalExerciseName(e.id)&&originalExerciseName(e.id)!==e.name?' · '+originalExerciseName(e.id):''}</Text></TouchableOpacity>:<View><Text>{e.name}</Text><Text color="secondary" variant="caption">{e.group}{customIds.has(e.id)?' · Своё':''}{originalExerciseName(e.id)&&originalExerciseName(e.id)!==e.name?' · '+originalExerciseName(e.id):''}</Text></View>}{customIds.has(e.id)&&onCustomChange?<View style={{flexDirection:'row',gap:6,flexWrap:'wrap'}}><Button title="Изменить" size="sm" variant="ghost" disabled={busy} onPress={()=>begin(e)}/><Button title="Удалить" size="sm" variant="ghost" disabled={busy} onPress={()=>remove(e)}/></View>:null}</View>)}
  {!rows.length&&<Text color="secondary">Не найдено. Можно добавить своё упражнение или вписать название вручную.</Text>}
  {rows.length>limit&&<Button title={'Показать ещё ('+(rows.length-limit)+')'} variant="secondary" size="sm" onPress={()=>setLimit(n=>n+20)}/>}
  </>}
  {error?<Text color="error">{error}</Text>:null}
 </View>;
}
