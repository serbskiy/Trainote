import AsyncStorage from '@react-native-async-storage/async-storage';
import {Platform} from 'react-native';
import {localAcceptance} from '@/db/workspace';
import {appendPilotEvent,newPilotLog,parsePilotLog,pilotScreen,type PilotLog} from './pilotLogRules';
export const pilotAvailable=localAcceptance&&Platform.OS==='ios';
const KEY='trainote.pilot.diagnostics.v1';
let queue:Promise<unknown>=Promise.resolve();
function serial<T>(work:()=>Promise<T>):Promise<T>{const next=queue.then(work,work);queue=next.catch(()=>{});return next;}
async function read(){return parsePilotLog(await AsyncStorage.getItem(KEY));}
export const getPilotLog=()=>serial(async()=>pilotAvailable?read():null);
export const startPilotLog=()=>serial(async()=>{if(!pilotAvailable)throw Error('Недоступно');if(await read())throw Error('Сначала сохраните или удалите предыдущий отчёт');const log=newPilotLog(Date.now());await AsyncStorage.setItem(KEY,JSON.stringify(log));return log;});
export const stopPilotLog=()=>serial(async()=>{const log=await read();if(log){const stopped={...log,stopped:true};await AsyncStorage.setItem(KEY,JSON.stringify(stopped));return stopped;}return null;});
export const clearPilotLog=()=>serial(async()=>{await AsyncStorage.removeItem(KEY);});
function record(kind:'screen'|'action',code:string){if(!pilotAvailable)return;const at=Date.now();void serial(async()=>{const log=await read();if(!log)return;const updated=appendPilotEvent(log,kind,code,at);if(updated!==log)await AsyncStorage.setItem(KEY,JSON.stringify(updated));}).catch(()=>{/* diagnostics must never block normal operations */});}
export function pilotAction(code:string){record('action',code);}
export function pilotVisit(path:string){const code=pilotScreen(path);if(code)record('screen',code);}
