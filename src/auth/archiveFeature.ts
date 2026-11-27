import {Platform} from 'react-native';
// Do not ship an unaccepted destructive flow in production.
export const nativeArchiveEnabled=Platform.OS==='ios'&&__DEV__&&process.env.EXPO_PUBLIC_ENABLE_NATIVE_ARCHIVE_RESTORE==='true';
