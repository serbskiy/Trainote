import React,{useState,useEffect} from 'react';
import {View,ScrollView,Switch,Linking,Platform} from 'react-native';
import {Alert} from '@/utils/platformAlert';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useRouter} from 'expo-router';
import {useTheme} from '@/hooks/useTheme';
import {Text} from '@/components/Text';
import {Button} from '@/components/Button';
import {HelpButton} from '@/components/HelpButton';
import {refreshLocalReminders,requestReminderPermission} from '@/utils/localReminders';
import {DEFAULT_NOTIFICATION_PREFERENCES,NOTIFICATION_PREFERENCES_KEY,readNotificationPreferences,type NotificationPreferences,type NotificationKey} from '@/utils/notificationPreferences';
const KEY=NOTIFICATION_PREFERENCES_KEY;
const categories:{key:NotificationKey;label:string;description:string}[]=[
 {key:'upcoming',label:'Предстоящие занятия',description:'Напоминания перед началом'},
 {key:'tomorrow',label:'Расписание на завтра',description:'Сводка следующего дня'},
 {key:'blocks',label:'Окончание блока',description:'Остаток занятий и срок'},
 {key:'wellbeing',label:'Самочувствие подопечных',description:'Напоминание уточнить состояние'},
];
const display:{key:NotificationKey;label:string;description:string}[]=[
 {key:'banner',label:'Баннеры в приложении',description:'Показ при открытом Trainote'},
 {key:'sound',label:'Звук',description:'Звуковое сопровождение напоминаний'},
 {key:'badge',label:'Значок непрочитанного',description:'Счётчик на иконке приложения'},
];
export default function NotificationSettings(){
 const {colors,spacing}=useTheme(),router=useRouter();
 const [prefs,setPrefs]=useState<NotificationPreferences>(DEFAULT_NOTIFICATION_PREFERENCES);
 const [permissionMessage,setPermissionMessage]=useState('');
 const enableSystem=async()=>{try{const granted=await requestReminderPermission();setPermissionMessage(granted?'Разрешение получено.':'Уведомления не разрешены. Проверьте настройки iPhone.');if(granted)await refreshLocalReminders();}catch{setPermissionMessage('Не удалось настроить системные уведомления.');}};
 const [loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[error,setError]=useState('');
 useEffect(()=>{let active=true;void AsyncStorage.getItem(KEY).then(raw=>{if(active)setPrefs(readNotificationPreferences(raw));},()=>{if(active)setError('Не удалось прочитать настройки');}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[]);
 const toggle=async(key:NotificationKey,value:boolean)=>{
  if(loading||saving)return;
  const next={...prefs,[key]:value};setSaving(true);setError('');
  try{await AsyncStorage.setItem(KEY,JSON.stringify(next));setPrefs(next);await refreshLocalReminders();}
  catch{setError('Не удалось сохранить настройки');}finally{setSaving(false);}
 };
 const row=(key:NotificationKey,label:string,description:string)=><View key={key} style={{flexDirection:'row',alignItems:'center',gap:12,paddingVertical:10}}>
  <View style={{flex:1,minWidth:0,gap:4}}><Text>{label}</Text><Text color="secondary" variant="caption">{description}</Text></View>
  <Switch accessibilityLabel={label} value={prefs[key]} disabled={loading||saving||(key!=='enabled'&&!prefs.enabled)} onValueChange={v=>void toggle(key,v)} trackColor={{false:colors.borderStrong,true:colors.accent}}/>
 </View>;
 return <SafeAreaView style={{flex:1,backgroundColor:colors.background}}>
  <View style={{padding:spacing.md,flexDirection:'row',alignItems:'center',gap:4}}><Text variant="h2" style={{flex:1,minWidth:0}}>Уведомления</Text><HelpButton topic="notifications"/><Button title="Назад" size="sm" variant="ghost" onPress={()=>router.back()}/></View>
  <ScrollView contentContainerStyle={{padding:spacing.md,gap:spacing.md}}>
   <Text variant="bodySmall" color="warning">{Platform.OS==='web'?'Системные напоминания доступны на телефоне.':'Напоминания планируются локально на ближайшие 14 дней. Расписание обновляется при работе с приложением. Нативная доставка требует проверки на устройстве.'}</Text>
   <View style={{padding:12,borderRadius:14,backgroundColor:colors.surface}}>{row('enabled','Напоминания Trainote','Общий переключатель предпочтений')}</View>
   <Text variant="labelLarge">О чём напоминать</Text>
   <View style={{padding:12,borderRadius:14,backgroundColor:colors.surface}}>{categories.filter(x=>x.key!=='wellbeing').map(x=>row(x.key,x.label,x.description))}<Text color="secondary" variant="caption">Напоминания о самочувствии — отдельная функция, пока не подключена.</Text></View>
   <Text variant="labelLarge">Предпочтения показа</Text>
   <View style={{padding:12,borderRadius:14,backgroundColor:colors.surface}}>{display.filter(x=>x.key!=='badge').map(x=>row(x.key,x.label,x.description))}<Text color="secondary" variant="caption">Счётчик на значке пока не подключён.</Text></View>
   <View style={{padding:12,borderRadius:14,backgroundColor:colors.surface,gap:12}}>
    <Text variant="h4">Системные уведомления</Text>
    <Text color="secondary" variant="bodySmall">Экран блокировки, центр уведомлений, системные баннеры, звук и вибрация настраиваются в телефоне. Разрешения и режим «Не беспокоить» имеют приоритет.</Text>
    {Platform.OS!=='web'&&<Button title="Разрешить системные уведомления" onPress={()=>void enableSystem()}/>}
    {permissionMessage?<Text color="secondary">{permissionMessage}</Text>:null}
    {Platform.OS!=='web'&&<Button title="Открыть настройки устройства" variant="secondary" onPress={()=>void Linking.openSettings().catch(()=>Alert.alert('Не удалось открыть настройки'))}/>}
    <Text color="secondary" variant="caption">При тестировании в Expo Go открываются настройки Expo Go. В отдельной сборке — настройки Trainote.</Text>
    <Text variant="h4">Умные часы</Text>
    <Text color="secondary" variant="bodySmall">Дублирование на часы зависит от сопряжения, настроек телефона и приложения часов. На Apple Watch: Watch → Уведомления → дублирование уведомлений iPhone.</Text>
   </View>
   {error?<Text color="error">{error}</Text>:null}
  </ScrollView>
 </SafeAreaView>;
}
