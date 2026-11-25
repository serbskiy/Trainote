import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ThemeProvider, useTheme } from '@/hooks/useTheme';
import { ClientsProvider } from '@/hooks/useClients';
import { SafeAreaProvider } from 'react-native-safe-area-context';

function Navigation() {
  const { colors, resolvedMode } = useTheme();
  return (
    <>
      <StatusBar style={resolvedMode === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />
    </>
  );
}
export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <ClientsProvider><Navigation /></ClientsProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
