import {Platform} from 'react-native';
import {localAcceptance} from '../db/workspace';
// Do not ship an unaccepted destructive flow in production.
export const nativeArchiveEnabled=!localAcceptance&&Platform.OS==='ios'&&__DEV__&&process.env.EXPO_PUBLIC_ENABLE_NATIVE_ARCHIVE_RESTORE==='true';
