import {Platform} from 'react-native';
// Explicit test build only. The server has its own independent deployment gate.
export const nativeDeletionEnabled=Platform.OS==='ios'&&__DEV__&&process.env.EXPO_PUBLIC_ENABLE_NATIVE_ACCOUNT_DELETION==='true';
