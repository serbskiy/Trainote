import React from 'react';
import { Tabs } from 'expo-router';
import { View, Platform, useWindowDimensions } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { BrandHeader } from '@/components/BrandHeader';

export default function TabLayout() {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const {bottom}=useSafeAreaInsets();
  const desktop = Platform.OS === 'web' && width >= 900;

  return (
    <View style={{flex:1,backgroundColor:colors.background}}>
    <BrandHeader/>
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarActiveBackgroundColor: desktop ? colors.accentLight : colors.surface,
        tabBarInactiveBackgroundColor: colors.surface,
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarShowLabel: true,
        tabBarLabelPosition: desktop?'beside-icon':'below-icon',
        tabBarLabelStyle: {fontSize: desktop ? 14 : width<360?10:11, fontWeight: '600'},
        tabBarPosition: desktop ? 'left' : 'bottom',
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          paddingTop: 4,
          ...(!desktop?{height:66+bottom,paddingBottom:bottom+4}:{}),
          ...(desktop ? { width: 224, paddingTop: 24, paddingHorizontal: 10, borderRightColor: colors.border } : {}),
        },
        tabBarItemStyle: {
          paddingBottom: 3,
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
              size={23}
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
              size={23}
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
              size={23}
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
              size={23}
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
            <MaterialCommunityIcons name="chart-bar" size={23} color={typeof color === 'number' ? colors.textTertiary : (color ?? colors.textTertiary)} />
          ),
        }}
      />
    </Tabs>
    </View>
  );
}