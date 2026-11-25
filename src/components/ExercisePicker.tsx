import React,{useState} from 'react';
import {View,TouchableOpacity} from 'react-native';
import {useTheme} from '@/hooks/useTheme';
import {Input} from '@/components/Input';
import {Text} from '@/components/Text';
import {Button} from '@/components/Button';
import {EXERCISE_GROUPS,searchExercises} from '@/utils/exerciseSearch';
export function ExercisePicker({onChoose,onClose}:{onChoose:(name:string)=>void;onClose:()=>void}){
 const {colors}=useTheme(),[query,setQuery]=useState(''),[group,setGroup]=useState('Все');
 const rows=searchExercises(query,group);
 return <View style={{padding:10,borderWidth:1,borderColor:colors.border,borderRadius:12,gap:8}}>
  <View style={{flexDirection:'row',alignItems:'center',gap:6}}><Text variant="label" style={{flex:1}}>Каталог упражнений</Text><Button title="Закрыть" variant="ghost" size="sm" onPress={onClose}/></View>
  <Input label="Поиск" value={query} onChangeText={setQuery} placeholder="Например, румынка или платформа"/>
  <View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}>{EXERCISE_GROUPS.map(g=><TouchableOpacity key={g} accessibilityRole="button" accessibilityState={{selected:g===group}} onPress={()=>setGroup(g)} style={{padding:8,borderRadius:8,backgroundColor:g===group?colors.accent:colors.surfaceElevated}}><Text variant="caption" color={g===group?'inverse':'primary'}>{g}</Text></TouchableOpacity>)}</View>
  {rows.slice(0,12).map(e=><TouchableOpacity key={e.id} accessibilityRole="button" onPress={()=>onChoose(e.name)} style={{padding:8,borderBottomWidth:1,borderColor:colors.border,gap:3}}><Text>{e.name}</Text><Text color="secondary" variant="caption">{e.group}</Text></TouchableOpacity>)}
  {!rows.length&&<Text color="secondary">Не найдено. Можно вписать своё название вручную.</Text>}
  {rows.length>12&&<Text variant="caption" color="secondary">Показаны первые 12 из {rows.length}. Уточните поиск или группу.</Text>}
 </View>;
}
