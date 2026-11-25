import React from 'react';
import { Slot } from 'expo-router';
import { ThemeProvider } from './src/hooks/useTheme';
import { SafeAreaProvider } from 'react-native-safe-area-context';

export default function RootLayout() {
  return (
    <ThemeProvider>
      <SafeAreaProvider>
        <Slot />
      </SafeAreaProvider>
    </ThemeProvider>
  );
}