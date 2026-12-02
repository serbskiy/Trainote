/**
 * Settings Screen
 * Accessible from header on Home screen
 */

import React from 'react';
import { View, StyleSheet, Platform, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/useTheme';
import { Text } from '@/components/Text';
import { Card } from '@/components/Card';
import { HelpButton } from '@/components/HelpButton';
import {PilotDiagnostics} from '@/components/PilotDiagnostics';
import {localAcceptance} from '@/db/workspace';

const SettingsScreen: React.FC = () => {
  const router = useRouter();
  const { themeMode, setThemeMode, colors, spacing, typography } = useTheme();

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
      paddingHorizontal: spacing.md,
      width:'100%',maxWidth:760,alignSelf:'center',
    },
    header: {
      marginBottom: spacing.sm,
      paddingTop: spacing.md,
      paddingBottom: spacing.md,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    title: {
      ...typography.styles.h1,
      color: colors.textPrimary,
    },
    section: {
      marginBottom: spacing.xl,
    },
    sectionTitle: {
      ...typography.styles.labelLarge,
      color: colors.textSecondary,
      marginBottom: spacing.md,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
    },
    themeOption: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: spacing.md,
    },
    themeOptionContent: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      flex:1,minWidth:0,
    },
    themeOptionText: {
      ...typography.styles.body,
      color: colors.textPrimary,
    },
    themeOptionDesc: {
      ...typography.styles.caption,
      color: colors.textTertiary,
      marginTop: 2,
    },
    divider: {
      height: spacing.borderWidth.hairline,
      backgroundColor: colors.divider,
      marginHorizontal: -spacing.md,
    },
    card: {
      padding: spacing.md,
      backgroundColor: colors.surface,
      borderRadius: spacing.radius.lg,
      marginBottom: spacing.sm,
      borderWidth: 1,
      borderColor: colors.border,
    },
    version: {
      ...typography.styles.caption,
      color: colors.textTertiary,
      textAlign: 'center',
      marginTop: spacing['2xl'],
    },
    indicator: {
      width: 20,
      height: 20,
      borderRadius: 10,
      borderWidth: 2,
      backgroundColor: 'transparent',
    },
    indicatorActive: {
      backgroundColor: colors.accent,
      borderColor: colors.accent,
    },
    indicatorInactive: {
      borderColor: colors.border,
    },
    checkmark: {
      color: colors.accent,
      fontWeight: '600',
      fontSize: 14,
    },
  });

  const themeOptions: { value: 'light' | 'dark' | 'system'; label: string; desc: string }[] = [
    { value: 'light', label: 'Светлая', desc: 'Всегда светлая тема' },
    { value: 'dark', label: 'Тёмная', desc: 'Всегда тёмная тема (по умолчанию)' },
    { value: 'system', label: 'Системная', desc: 'Следует за настройками устройства' },
  ];

  const renderThemeOption = (option: typeof themeOptions[0]) => {
    const isActive = themeMode === option.value;
    return (
      <TouchableOpacity
        key={option.value}
        style={styles.themeOption}
        onPress={() => setThemeMode(option.value)}
        activeOpacity={0.8}
        accessibilityRole="radio"
        accessibilityLabel={option.label}
        accessibilityState={{checked:isActive}}
        aria-checked={isActive}
        testID={'theme-option-'+option.value}
      >
        <View style={styles.themeOptionContent}>
          <View
            style={[
              styles.indicator,
              isActive ? styles.indicatorActive : styles.indicatorInactive,
            ]}
          />
          <View style={{flex:1,minWidth:0}}>
            <Text style={styles.themeOptionText}>{option.label}</Text>
            <Text style={styles.themeOptionDesc}>{option.desc}</Text>
          </View>
        </View>
        {isActive && <Text style={styles.checkmark}>✓</Text>}
      </TouchableOpacity>
    );
  };

  // Need to import TouchableOpacity
  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={{ paddingBottom: spacing.xl }}>
      <View style={styles.header}>
        <Text testID="settings-heading" variant="h1" style={[styles.title,{flex:1,minWidth:0}]}>Настройки</Text><HelpButton topic="settings"/>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Назад" onPress={() => router.canGoBack() ? router.back() : router.replace('/(tabs)/home')} style={{ padding: spacing.sm }}><MaterialCommunityIcons name="close" size={26} color={colors.textPrimary} /></TouchableOpacity>
      </View>

      <Card style={styles.card}>
        <TouchableOpacity accessibilityRole="button" onPress={()=>router.push('/account')} style={[styles.themeOption,{gap:12}]}><View style={{width:44,height:44,borderRadius:12,backgroundColor:colors.accentLight,alignItems:'center',justifyContent:'center'}}><MaterialCommunityIcons name="account-outline" size={26} color={colors.accent}/></View><View style={{flex:1,minWidth:0,gap:4}}><Text weight="semibold">Аккаунт Trainote</Text><Text variant="caption" color="secondary">{localAcceptance?'Локальная приёмка · отдельная тестовая база':'Личное рабочее пространство · тестовый режим'}</Text></View><MaterialCommunityIcons name="chevron-right" size={24} color={colors.textSecondary}/></TouchableOpacity>
      </Card>
      <Card style={styles.card}>
        <Text variant="labelLarge" style={styles.sectionTitle}>Внешний вид</Text>
        {themeOptions.map(renderThemeOption)}
      </Card>

      <Card style={styles.card}>
        <Text variant="labelLarge" style={styles.sectionTitle}>Данные</Text>
        <TouchableOpacity accessibilityRole="button" onPress={()=>router.push('/workout-templates')} style={styles.themeOption}><View style={{flex:1,minWidth:0,gap:4}}><Text>Шаблоны тренировок</Text><Text variant="caption" color="secondary">Персональные программы и копирование</Text></View><MaterialCommunityIcons name="chevron-right" size={24} color={colors.textSecondary}/></TouchableOpacity>
        <TouchableOpacity accessibilityRole="button" onPress={()=>router.push('/exercise-catalog')} style={styles.themeOption}><View style={{flex:1,minWidth:0,gap:4}}><Text>Каталог упражнений</Text><Text variant="caption" color="secondary">Свои упражнения и синонимы</Text></View><MaterialCommunityIcons name="chevron-right" size={24} color={colors.textSecondary}/></TouchableOpacity>
        <TouchableOpacity accessibilityRole="button" onPress={() => router.push('/import-data')} style={styles.themeOption}>
          <View style={{flex:1,minWidth:0,gap:4}}><Text>Импорт данных</Text><Text variant="caption" color="secondary">Текстовые заметки и таблицы</Text></View>
          <MaterialCommunityIcons name="chevron-right" size={24} color={colors.textSecondary}/>
        </TouchableOpacity>
        <View style={styles.divider}/>
        <TouchableOpacity accessibilityRole="button" onPress={()=>router.push('/backup')} style={styles.themeOption}>
          <View style={{flex:1,minWidth:0,gap:4}}><Text>Резервные копии</Text><Text variant="caption" color="secondary">Экспорт, восстановление и перенос</Text></View><MaterialCommunityIcons name="chevron-right" size={24} color={colors.textSecondary}/>
        </TouchableOpacity>
      </Card>

      <Card style={styles.card}>
        <TouchableOpacity accessibilityRole="button" onPress={()=>router.push('/notification-settings')} style={styles.themeOption}>
          <View style={{flex:1,minWidth:0,gap:4}}><Text>Уведомления</Text><Text variant="caption" color="secondary">Напоминания, звук и системные настройки</Text></View><MaterialCommunityIcons name="chevron-right" size={24} color={colors.textSecondary}/>
        </TouchableOpacity>
        <View style={styles.divider}/>
        <TouchableOpacity accessibilityRole="button" onPress={()=>router.push('/help')} style={styles.themeOption}>
          <View style={{flex:1,minWidth:0,gap:4}}><Text>Помощь</Text><Text variant="caption" color="secondary">Инструкции и повтор обучения</Text></View><MaterialCommunityIcons name="chevron-right" size={24} color={colors.textSecondary}/>
        </TouchableOpacity>
      </Card>
      {localAcceptance&&Platform.OS==='ios'?<Card style={styles.card}><PilotDiagnostics/></Card>:null}
      <Card style={styles.card}>
        <Text variant="labelLarge" style={styles.sectionTitle}>О приложении</Text>
        <View style={styles.themeOption}>
          <View style={styles.themeOptionContent}>
            <Text style={styles.themeOptionText}>Версия</Text>
          </View>
          <Text style={{ ...typography.styles.caption, color: colors.textTertiary }}>0.3.0 (MVP)</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.themeOption}>
          <View style={styles.themeOptionContent}>
            <Text style={styles.themeOptionText}>Платформа</Text>
          </View>
          <Text style={{ ...typography.styles.caption, color: colors.textTertiary }}>
            {Platform.OS === 'ios' ? 'iOS' : Platform.OS === 'web' ? 'Web' : 'Android'} / Expo
          </Text>
        </View>
      </Card>

      <View style={{alignItems:'center',gap:4,marginVertical:24}}><Text variant="h3" weight="bold" style={{letterSpacing:-1}}>TRAI<Text variant="h3" weight="bold" color="accent">NOTE.</Text></Text><Text variant="caption" color="secondary">Рабочий ассистент тренера</Text></View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default SettingsScreen;