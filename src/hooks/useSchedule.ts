import {useCallback,useRef,useState} from 'react';
import {useFocusEffect} from 'expo-router';
import {getSchedule,type ScheduleEvent} from '@/db/schedule';
type Snapshot={key:string;events:ScheduleEvent[];error:string|null};
export function useSchedule(from:string,to=from){
 const [state,setState]=useState<Snapshot|null>(null);
 const counter=useRef(0),key=from+'|'+to;
 useFocusEffect(useCallback(()=>{
  let active=true;
  const poll=()=>{const request=++counter.current;void getSchedule(from,to).then(events=>{if(active&&counter.current===request)setState({key,events,error:null});},err=>{if(active&&counter.current===request)setState({key,events:[],error:err instanceof Error?err.message:'Ошибка загрузки'});});};
  poll();const timer=setInterval(poll,60000);
  return()=>{active=false;clearInterval(timer);};
 },[from,to,key]));
 const refresh=useCallback(async()=>{
  const n=++counter.current;
  try{const events=await getSchedule(from,to);if(counter.current===n)setState({key,events,error:null});}
  catch(err){if(counter.current===n)setState({key,events:[],error:err instanceof Error?err.message:'Ошибка загрузки'});}
 },[from,to,key]);
 const current=state?.key===key?state:null;
 return {events:current?.events??[],loading:!current,error:current?.error??null,refresh};
}
