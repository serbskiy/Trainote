import React from 'react';
import { Tabs } from 'expo-router';
import { Platform, useWindowDimensions } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export default function TabLayout() {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const desktop = Platform.OS === 'web' && width >= 900;

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarActiveBackgroundColor: colors.accentLight,
        tabBarInactiveBackgroundColor: colors.surface,
        headerShown: false,
        tabBarPosition: desktop ? 'left' : 'bottom',
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.divider,
          paddingBottom: 8,
          paddingTop: 4,
          ...(desktop ? { width: 216, paddingTop: 24, paddingHorizontal: 10, borderRightColor: colors.border } : {}),
        },
        tabBarItemStyle: {
          paddingBottom: 4,
          ...(desktop ? { borderRadius: 10, marginBottom: 6 } : {}),
        },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: 'Главная',
          tabBarIcon: ({ color, focused }) => (
            <MaterialCommunityIcons
              name={focused ? 'home' : 'home-outline'}
              size={26}
              color={typeof color === 'number' ? colors.textTertiary : (color ?? colors.textTertiary)}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="calendar"
        options={{
          title: 'Календарь',
          tabBarIcon: ({ color, focused }) => (
            <MaterialCommunityIcons
              name={focused ? 'calendar-month' : 'calendar-month-outline'}
              size={26}
              color={typeof color === 'number' ? colors.textTertiary : (color ?? colors.textTertiary)}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="clients"
        options={{
          title: 'Подопечные',
          tabBarIcon: ({ color, focused }) => (
            <MaterialCommunityIcons
              name={focused ? 'account-group' : 'account-group-outline'}
              size={26}
              color={typeof color === 'number' ? colors.textTertiary : (color ?? colors.textTertiary)}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="progress"
        options={{
          title: 'Прогресс',
          tabBarIcon: ({ color, focused }) => (
            <MaterialCommunityIcons
              name={focused ? 'chart-line' : 'chart-line-variant'}
              size={26}
              color={typeof color === 'number' ? colors.textTertiary : (color ?? colors.textTertiary)}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="analytics"
        options={{
          title: 'Аналитика',
          tabBarIcon: ({ color }) => (
            <MaterialCommunityIcons name="chart-bar" size={26} color={typeof color === 'number' ? colors.textTertiary : (color ?? colors.textTertiary)} />
          ),
        }}
      />
    </Tabs>
  );
}