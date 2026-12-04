// Native-only staging adapter. No deletion UI or server request is enabled by this module.
import {Platform} from 'react-native';
import * as SecureStore from 'expo-secure-store';
import {getRandomBytesAsync} from 'expo-crypto';
import {parseDeletionRecord} from './deletionCoordinator';
const KEY='trainote.deletion.pending.v2';
function nativeOnly(){if(Platform.OS==='web')throw Error('Account deletion storage is not supported on web yet');}
export const deletionStorage={
 async read(){nativeOnly();return SecureStore.getItemAsync(KEY);},
 async write(raw:string){nativeOnly();if(!parseDeletionRecord(raw))throw Error('Invalid deletion record');await SecureStore.setItemAsync(KEY,raw,{keychainAccessible:SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY});},
 async clear(){nativeOnly();await SecureStore.deleteItemAsync(KEY);},
};
export async function generateDeletionReceipt(){
 nativeOnly();
 const bytes=await getRandomBytesAsync(32);
 return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
}
