import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ThemeProvider, useTheme } from '@/hooks/useTheme';
import { ClientsProvider } from '@/hooks/useClients';
import { TourProvider } from '@/components/GuidedTour';
import { PilotRuntime } from '@/components/PilotRuntime';
import { ReminderRuntime } from '@/components/ReminderRuntime';
import { WorkspaceGate } from '@/auth/WorkspaceGate';
import { DeletionStartupGate } from '@/auth/DeletionStartupGate';
import { MaintenanceStartupGate } from '@/auth/MaintenanceStartupGate';
import { SafeAreaProvider,initialWindowMetrics } from 'react-native-safe-area-context';

function Navigation() {
  const { colors, resolvedMode } = useTheme();
  return (
    <>
      <StatusBar style={resolvedMode === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
        <Stack.Screen name="journal-edit" options={{gestureEnabled:false}}/>
        <Stack.Screen name="workout-templates" options={{gestureEnabled:false}}/>
        <Stack.Screen name="training-blocks" options={{gestureEnabled:false}}/>
        <Stack.Screen name="training-notes" options={{gestureEnabled:false}}/>
        <Stack.Screen name="import-data" options={{gestureEnabled:false}}/>
        <Stack.Screen name="import-table" options={{gestureEnabled:false}}/>
      </Stack>
    </>
  );
}
export default function RootLayout() {
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <ThemeProvider>
        <DeletionStartupGate><MaintenanceStartupGate><WorkspaceGate><ClientsProvider><TourProvider><ReminderRuntime/><PilotRuntime/><Navigation /></TourProvider></ClientsProvider></WorkspaceGate></MaintenanceStartupGate></DeletionStartupGate>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
