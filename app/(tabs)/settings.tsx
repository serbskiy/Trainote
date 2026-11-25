/**
 * Settings Screen
 * App settings including theme selection
 */

import React from 'react';
import { View, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@/hooks/useTheme';
import { Text } from '@/components/Text';
import { Card } from '@/components/Card';

const SettingsScreen: React.FC = () => {
  const { themeMode, colors, spacing, typography } = useTheme();

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
      paddingHorizontal: spacing.md,
    },
    header: {
      marginBottom: spacing.lg,
      paddingTop: spacing.md,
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
    },
    version: {
      ...typography.styles.caption,
      color: colors.textTertiary,
      textAlign: 'center',
      marginTop: spacing['2xl'],
    },
  });

  const themeOptions: { value: 'light' | 'dark' | 'system'; label: string; desc: string }[] = [
    { value: 'light', label: 'Светлая', desc: 'Всегда светлая тема' },
    { value: 'dark', label: 'Тёмная', desc: 'Всегда тёмная тема' },
    { value: 'system', label: 'Системная', desc: 'Следует за настройками iOS' },
  ];

  const renderThemeOption = (option: typeof themeOptions[0]) => {
    const isActive = themeMode === option.value;
    return (
      <View key={option.value} style={styles.themeOption}>
        <View style={styles.themeOptionContent}>
          <View
            style={{
              width: 20,
              height: 20,
              borderRadius: 10,
              borderWidth: 2,
              borderColor: isActive ? colors.accent : colors.border,
              backgroundColor: isActive ? colors.accent : 'transparent',
            }}
          />
          <View>
            <Text style={styles.themeOptionText}>{option.label}</Text>
            <Text style={styles.themeOptionDesc}>{option.desc}</Text>
          </View>
        </View>
        {isActive && <Text style={{ color: colors.accent, fontWeight: '600' }}>✓</Text>}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Text variant="h1" style={styles.title}>Настройки</Text>
      </View>

      <Card style={styles.card}>
        <Text variant="labelLarge" style={styles.sectionTitle}>Внешний вид</Text>
        {themeOptions.map(renderThemeOption)}
      </Card>

      <Card style={styles.card}>
        <Text variant="labelLarge" style={styles.sectionTitle}>О приложении</Text>
        <View style={styles.themeOption}>
          <View style={styles.themeOptionContent}>
            <Text style={styles.themeOptionText}>Версия</Text>
          </View>
          <Text style={{ ...typography.styles.caption, color: colors.textTertiary }}>1.0.0 (Beta)</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.themeOption}>
          <View style={styles.themeOptionContent}>
            <Text style={styles.themeOptionText}>Платформа</Text>
          </View>
          <Text style={{ ...typography.styles.caption, color: colors.textTertiary }}>iOS / Expo</Text>
        </View>
      </Card>

      <Text variant="caption" style={styles.version}>
        Trainote — Планер для фитнес-тренеров
      </Text>
    </SafeAreaView>
  );
};

export default SettingsScreen;