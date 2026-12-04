import React,{useState} from 'react';
import {View,TouchableOpacity} from 'react-native';
import {MaterialCommunityIcons} from '@expo/vector-icons';
import {useTheme} from '@/hooks/useTheme';
import {Text} from './Text';
import {Input} from './Input';
import {Button} from './Button';
import {Avatar} from './Avatar';
import type {Client} from '@/db/database';
import type {JournalSummary} from '@/db/trainingNotes';
export function ClientFormat({client}:{client:Client}){
 return <Text variant="caption" color={client.trainingFormat==='online'?'accent':client.trainingFormat==='offline'?'success':'secondary'}>{client.trainingFormat==='online'?'Онлайн':client.trainingFormat==='offline'?'Офлайн':'Формат не указан'}</Text>;
}
export function JournalClientList({clients,summaries,onChoose,summaryState='ready'}:{clients:Client[];summaries:JournalSummary[];onChoose:(id:string)=>void;summaryState?:'ready'|'loading'|'error'}){
 const {colors}=useTheme(),[query,setQuery]=useState(''),[format,setFormat]=useState('all');
 const byClient=new Map(summaries.map(s=>[s.clientId,s]));
 const filtered=clients.filter(c=>c.name.toLowerCase().includes(query.trim().toLowerCase())&&(format==='all'||(c.trainingFormat??'unspecified')===format));
 return <View style={{gap:10}}>
  <Input value={query} onChangeText={setQuery} placeholder="Поиск подопечного" autoCorrect={false}/>
  <View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}>{[['all','Все'],['online','Онлайн'],['offline','Офлайн'],['unspecified','Не указан']].map(([key,label])=><Button key={key} title={label} size="sm" variant={format===key?'primary':'secondary'} onPress={()=>setFormat(key)}/>)}</View>
  {filtered.map(c=>{
   const history=byClient.get(c.id);
   return <TouchableOpacity key={c.id} accessibilityRole="button" accessibilityLabel={c.name} onPress={()=>onChoose(c.id)} style={{flexDirection:'row',alignItems:'center',gap:12,padding:14,backgroundColor:colors.surface,borderRadius:14,borderWidth:1,borderColor:colors.border}}>
    <Avatar name={c.name} color={c.avatarColor} size="md"/>
    <View style={{flex:1,minWidth:0,gap:4}}><Text weight="semibold">{c.name}{c.archived?' · Архив':''}</Text><ClientFormat client={c}/><Text color="secondary" variant="caption">{summaryState==='ready'?'Тренировок: '+(history?.count??0)+(history?' · Последняя: '+history.lastDate:''):summaryState==='loading'?'Загрузка истории…':'История недоступна'}</Text></View>
    <MaterialCommunityIcons name="chevron-right" size={24} color={colors.accent}/>
   </TouchableOpacity>;
  })}
  {!filtered.length?<Text color="secondary">{clients.length?'Никого не найдено':'Добавьте подопечного в разделе «Подопечные».'}</Text>:null}
 </View>;
}
