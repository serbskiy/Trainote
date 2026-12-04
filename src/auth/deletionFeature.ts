import {Platform} from 'react-native';
import {localAcceptance} from '../db/workspace';
// Explicit test build only. The server has its own independent deployment gate.
export const nativeDeletionEnabled=!localAcceptance&&Platform.OS==='ios'&&__DEV__&&process.env.EXPO_PUBLIC_ENABLE_NATIVE_ACCOUNT_DELETION==='true';
