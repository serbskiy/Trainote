import {Platform} from 'react-native';
import * as SecureStore from 'expo-secure-store';
// Written before verifyOtp can persist a recovery session. Never store OTPs or passwords here.
const KEY='trainote.recovery.pending.v1';
export async function recoveryPending():Promise<boolean>{
 const value=Platform.OS==='web'?globalThis.localStorage.getItem(KEY):await SecureStore.getItemAsync(KEY);
 // Unexpected nonempty data is treated as pending, not permission to enter the workspace.
 return value!==null;
}
export async function beginRecovery(){
 if(Platform.OS==='web')globalThis.localStorage.setItem(KEY,'1');
 else await SecureStore.setItemAsync(KEY,'1');
}
export async function finishRecovery(){
 if(Platform.OS==='web')globalThis.localStorage.removeItem(KEY);
 else await SecureStore.deleteItemAsync(KEY);
}
