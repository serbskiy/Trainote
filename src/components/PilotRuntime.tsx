import {useEffect,useRef} from 'react';
import {AppState} from 'react-native';
import {usePathname} from 'expo-router';
import {pilotAction,pilotAvailable,pilotVisit} from '@/utils/pilotLog';
export function PilotRuntime(){
 const path=usePathname(),current=useRef(path);
 useEffect(()=>{if(!pilotAvailable)return;pilotAction('app_active');const sub=AppState.addEventListener('change',state=>{if(state==='active'){pilotAction('app_active');pilotVisit(current.current);}else if(state==='background')pilotAction('app_background');});return()=>sub.remove();},[]);
 useEffect(()=>{current.current=path;if(pilotAvailable)pilotVisit(path);},[path]);return null;
}
