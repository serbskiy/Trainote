import React,{useEffect,useState} from 'react';
import {View} from 'react-native';
import {File,Paths} from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import {Text} from './Text';
import {Button} from './Button';
import {Alert} from '@/utils/platformAlert';
import {clearPilotLog,getPilotLog,pilotAction,pilotAvailable,pilotVisit,startPilotLog,stopPilotLog} from '@/utils/pilotLog';
import type {PilotLog} from '@/utils/pilotLogRules';
export function PilotDiagnostics(){
 const [log,setLog]=useState<PilotLog|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[now,setNow]=useState(()=>Date.now());
 useEffect(()=>{if(!pilotAvailable)return;let alive=true;void getPilotLog().then(v=>{if(alive)setLog(v);},()=>{if(alive)setError('Не удалось прочитать отчёт');});return()=>{alive=false;};},[]);
 useEffect(()=>{if(!pilotAvailable)return;const timer=setInterval(()=>setNow(Date.now()),30000);return()=>clearInterval(timer);},[]);
 if(!pilotAvailable)return null;
 const active=!!log&&!log.stopped&&now<log.until;
 const run=async(fn:()=>Promise<void>)=>{if(busy)return;setBusy(true);setError('');try{await fn();setLog(await getPilotLog());setNow(Date.now());}catch{setError('Не удалось выполнить действие с диагностикой.');}finally{setBusy(false);}};
 const start=()=>Alert.alert('Включить диагностику на 7 дней?','Сохраняются названия экранов, время переходов и фиксированные коды основных действий и ошибок. Имена, записи клиентов, введённый текст и содержимое файлов не записываются. Отчёт только на этом телефоне; передача исключительно по вашему выбору. Можно остановить или удалить в любое время.',[{text:'Отмена',style:'cancel'},{text:'Согласна / согласен',onPress:()=>void run(async()=>{await startPilotLog();pilotAction('app_active');pilotVisit('/settings');})}]);
 const exportLog=()=>void run(async()=>{const data=await getPilotLog();if(!data)throw Error('Нет отчёта');if(!await Sharing.isAvailableAsync())throw Error('Нет системного меню');const file=new File(Paths.cache,'trainote-pilot-'+Date.now()+'.json');try{file.create();await file.write(JSON.stringify(data,null,2));await Sharing.shareAsync(file.uri,{mimeType:'application/json',UTI:'public.json',dialogTitle:'Отчёт тестирования Trainote'});}finally{try{if(file.exists)file.delete();}catch{/* cache fallback */}}});
 return <View style={{gap:10}}><Text variant="h4">Диагностика тестирования</Text><Text variant="bodySmall" color="secondary">Добровольный локальный журнал использования. Не записывает клиентские данные. Ничего не отправляется автоматически.</Text><Text color={active?'success':'secondary'}>{active?'Запись включена до '+new Date(log!.until).toLocaleString('ru-RU'):log?'Запись остановлена или срок закончился':'Запись выключена'}</Text>{log?<><Text variant="caption" color="secondary">Событий: {log.events.length}{log.dropped?' · пропущено из-за лимита: '+log.dropped:''}</Text>{active?<Button title="Остановить запись" variant="secondary" disabled={busy} onPress={()=>void run(async()=>{await stopPilotLog();})}/>:null}<Button title="Выгрузить отчёт тестирования" variant="secondary" disabled={busy} onPress={exportLog}/><Button title="Удалить журнал" variant="ghost" disabled={busy} onPress={()=>Alert.alert('Удалить журнал?','Запись остановится. Рабочие данные не затрагиваются.',[{text:'Отмена',style:'cancel'},{text:'Удалить',style:'destructive',onPress:()=>void run(clearPilotLog)}])}/></>:<Button title="Включить запись на 7 дней" disabled={busy} onPress={start}/>}
 {error?<Text color="error">{error}</Text>:null}</View>;
}
