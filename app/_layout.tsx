import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ThemeProvider, useTheme } from '@/hooks/useTheme';
import { ClientsProvider } from '@/hooks/useClients';
import { TourProvider } from '@/components/GuidedTour';
import { ReminderRuntime } from '@/components/ReminderRuntime';
import { WorkspaceGate } from '@/auth/WorkspaceGate';
import { DeletionStartupGate } from '@/auth/DeletionStartupGate';
import { MaintenanceStartupGate } from '@/auth/MaintenanceStartupGate';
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
        <DeletionStartupGate><MaintenanceStartupGate><WorkspaceGate><ClientsProvider><TourProvider><ReminderRuntime/><Navigation /></TourProvider></ClientsProvider></WorkspaceGate></MaintenanceStartupGate></DeletionStartupGate>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
