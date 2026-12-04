// Native staging only. No file path, recovery key, session or password is persisted.
import {Platform} from 'react-native';
import * as SecureStore from 'expo-secure-store';
import {parseMaintenanceIntent} from './maintenanceStartup';
const KEY='trainote.maintenance.pending.v1';
function nativeOnly(){if(Platform.OS==='web')throw Error('Maintenance not supported on web');}
export const maintenanceStorage={
 async read(){nativeOnly();return SecureStore.getItemAsync(KEY);},
 async write(raw:string){nativeOnly();if(!parseMaintenanceIntent(raw))throw Error('Invalid maintenance intent');await SecureStore.setItemAsync(KEY,raw,{keychainAccessible:SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY});},
 async clear(){nativeOnly();await SecureStore.deleteItemAsync(KEY);},
};
