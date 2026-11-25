import {FormScroll,useErrorScroll} from '@/components/FormScroll';
import React,{useCallback,useState} from 'react';
import {KeyboardAvoidingView,Platform,View,TouchableOpacity} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useFocusEffect,useRouter} from 'expo-router';
import {useTheme} from '@/hooks/useTheme';
import {useClients} from '@/hooks/useClients';
import {Text} from '@/components/Text';
import {Button} from '@/components/Button';
import {Input} from '@/components/Input';
import {HelpButton} from '@/components/HelpButton';
import {Alert} from '@/utils/platformAlert';
import {localDateKey} from '@/utils/calendarDate';
import {createTrainingBlock,closeTrainingBlock,getTrainingBlocks,type TrainingBlock} from '@/db/blocks';
export default function TrainingBlocks(){
 const {colors,spacing}=useTheme(),router=useRouter(),{clients,archivedClients}=useClients();
 const {scroll,anchor,reveal}=useErrorScroll();
 const [blocks,setBlocks]=useState<TrainingBlock[]>([]),[selected,setSelected]=useState(''),[adding,setAdding]=useState(false);
 const [name,setName]=useState('Блок тренировок'),[total,setTotal]=useState('8'),[used,setUsed]=useState('0'),[start,setStart]=useState(localDateKey(new Date())),[end,setEnd]=useState('');
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 const refresh=useCallback(async()=>{try{setBlocks(await getTrainingBlocks());setError('');}catch(e){setError(e instanceof Error?e.message:'Не удалось загрузить блоки');}},[]);
 useFocusEffect(useCallback(()=>{void refresh();const timer=setInterval(()=>void refresh(),60000);return()=>clearInterval(timer);},[refresh]));
 const save=async()=>{if(busy)return;setBusy(true);setError('');try{
  if(!selected||!total.trim()||!used.trim()){reveal(!selected?'client':'form');throw Error('Выберите подопечного и заполните количество');}
  await createTrainingBlock(selected,{name,total:Number(total),initialUsed:Number(used),startDate:start,endDate:end.trim()});
  setAdding(false);await refresh();
 }catch(e){setError(e instanceof Error?e.message:'Не удалось сохранить');if(selected)reveal('form');}finally{setBusy(false);}};
 const close=(id:string)=>Alert.alert('Закрыть блок?','История и списания сохранятся, новые занятия больше не будут списываться из этого блока.',[{text:'Отмена',style:'cancel'},{text:'Закрыть',onPress:async()=>{setBusy(true);try{await closeTrainingBlock(id);await refresh();}catch(e){setError(e instanceof Error?e.message:'Не удалось закрыть');}finally{setBusy(false);}}}]);
 const chip=(id:string,label:string)=><TouchableOpacity key={id} accessibilityRole="button" accessibilityState={{selected:selected===id}} disabled={busy} onPress={()=>setSelected(id)} style={{padding:10,borderRadius:10,backgroundColor:selected===id?colors.accent:colors.surface}}><Text color={selected===id?'inverse':'primary'}>{label}</Text></TouchableOpacity>;
 const today=localDateKey(new Date());
 return <SafeAreaView style={{flex:1,backgroundColor:colors.background}}>
  <View style={{padding:spacing.md,flexDirection:'row',alignItems:'center',gap:4}}><Text variant="h2" style={{flex:1,minWidth:0}}>Блоки тренировок</Text><HelpButton topic="blocks"/><Button title="Назад" size="sm" variant="ghost" disabled={busy} onPress={()=>router.back()}/></View>
  <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}><FormScroll ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:spacing.md,gap:12}}>
   <Text variant="caption" color="secondary">Выберите подопечного или просмотрите все блоки.</Text>
   <View onLayout={anchor('client')} style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{chip('','Все')}{[...clients,...archivedClients].map(c=>chip(c.id,c.name))}</View>
   <Button title={adding?'Отмена':'+ Создать блок'} variant={adding?'secondary':'primary'} disabled={busy} onPress={()=>{setAdding(v=>!v);setError('');}}/>
   {adding&&<View onLayout={anchor('form')} style={{backgroundColor:colors.surface,padding:12,borderRadius:12,gap:10}}>{error?<Text color="error">{error}</Text>:null}
    {!clients.some(c=>c.id===selected)&&<Text color="warning">Выберите активного подопечного выше.</Text>}
    <Input label="Название" value={name} onChangeText={setName}/>
    <Input label="Всего занятий" value={total} onChangeText={setTotal} keyboardType="number-pad"/>
    <Input label="Уже использовано (до переноса)" value={used} onChangeText={setUsed} keyboardType="number-pad"/>
    <Input label="Начало (ГГГГ-ММ-ДД)" value={start} onChangeText={setStart}/>
    <Input label="Окончание (необязательно)" value={end} onChangeText={setEnd} placeholder="ГГГГ-ММ-ДД"/>
    <Text variant="caption" color="secondary">Старые занятия до создания блока не списываются повторно. Укажите уже использованные вручную.</Text>
    <Button title="Сохранить блок" loading={busy} onPress={()=>void save()}/>
   </View>}
   {blocks.filter(b=>!selected||b.client_id===selected).map(b=><View key={b.id} style={{backgroundColor:colors.surface,padding:12,borderRadius:12,gap:8}}>
    <Text variant="label" color="accent">{b.client_name}</Text><Text variant="h4">{b.name}</Text>
    <Text>Осталось {Math.max(0,b.total-b.used)} из {b.total}</Text>
    <View style={{height:8,borderRadius:4,backgroundColor:colors.border,overflow:'hidden'}}><View style={{height:8,backgroundColor:colors.accent,width:Math.min(100,100*b.used/b.total)+'%' as `${number}%`}}/></View>
    <Text color="secondary" variant="caption">Использовано: {b.used} · {b.start_date} — {b.end_date||'Без срока'}</Text>
    <Text color={b.closed||b.end_date&&b.end_date<today?'secondary':b.used>=b.total?'warning':'success'}>{b.closed?'Закрыт':b.end_date&&b.end_date<today?'Срок истёк':b.used>=b.total?'Занятия закончились':b.start_date>today?'Ещё не начался':'Активен'}</Text>
    {!b.closed&&<Button title="Закрыть блок" size="sm" variant="ghost" disabled={busy} onPress={()=>close(b.id)}/>}
   </View>)}
   {!blocks.filter(b=>!selected||b.client_id===selected).length&&!adding&&<Text color="secondary">Блоков пока нет.</Text>}
   {error?<Text color="error">{error}</Text>:null}
  </FormScroll></KeyboardAvoidingView>
 </SafeAreaView>;
}
