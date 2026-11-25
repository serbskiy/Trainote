/**
 * Progress Screen
 * Placeholder for analytics - to be implemented
 */

import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@/hooks/useTheme';
import { Text } from '@/components/Text';
import { Button } from '@/components/Button';
import { HelpButton } from '@/components/HelpButton';
import { TourAnchor } from '@/components/GuidedTour';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const ProgressScreen: React.FC = () => {
  const { colors, spacing, typography } = useTheme();
  const router = useRouter();

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
      paddingHorizontal: spacing.md,
    },
    header: {
      paddingTop: spacing.md,
      paddingBottom: spacing.lg,
    },
    title: {
      ...typography.styles.h1,
      color: colors.textPrimary,
    },
    subtitle: {
      marginTop: spacing.xs,
      ...typography.styles.body,
      color: colors.textSecondary,
    },
    card: {
      backgroundColor: colors.surface,
      borderRadius: spacing.radius.xl,
      padding: spacing.xl,
      alignItems: 'center',
      borderWidth: spacing.borderWidth.hairline,
      borderColor: colors.border,
    },
    icon: {
      marginBottom: spacing.lg,
      opacity: 0.6,
    },
    cardTitle: {
      ...typography.styles.h3,
      color: colors.textPrimary,
      textAlign: 'center',
      marginBottom: spacing.sm,
    },
    cardDesc: {
      ...typography.styles.body,
      color: colors.textSecondary,
      textAlign: 'center',
      lineHeight: 22,
    },
    featureList: {
      marginTop: spacing.xl,
      width: '100%',
    },
    featureItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      paddingVertical: spacing.sm,
      borderBottomWidth: spacing.borderWidth.hairline,
      borderBottomColor: colors.divider,
    },
    featureIcon: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.accentLight,
      alignItems: 'center',
      justifyContent: 'center',
    },
    featureText: {
      flex: 1,
    },
    featureLabel: {
      fontSize: 15,
      fontWeight: '500',
      color: colors.textPrimary,
    },
    featureDesc: {
      fontSize: 13,
      color: colors.textTertiary,
      marginTop: 2,
    },
  });

  const features = [
    { icon: 'chart-bar' as const, label: 'Статистика тренера', desc: 'Занятия, часы, активные клиенты, конверсия' },
    { icon: 'chart-line' as const, label: 'Прогресс подопечных', desc: 'Веса, повторения, рекорды, динамика массы' },
    { icon: 'calendar-clock' as const, label: 'Рабочая нагрузка', desc: 'Занятость по дням, неделям, месяцам' },
    { icon: 'target' as const, label: 'Личные рекорды', desc: 'Автоматический учёт достижений клиентов' },
  ];

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={{ paddingBottom: spacing.xl }}>
      <View style={styles.header}>
        <View style={{flexDirection:'row',alignItems:'center'}}><Text style={[styles.title,{flex:1}]}>Прогресс</Text><HelpButton topic="progress"/></View>
        <Text style={styles.subtitle}>Аналитика тренировок и клиентов</Text>
      </View>

      <TourAnchor id="journal" style={{marginBottom:spacing.md}}><Button title="Тренировочный дневник" onPress={()=>router.push('/training-notes')}/></TourAnchor>
      <View style={styles.card}>
        <MaterialCommunityIcons name="chart-areaspline" size={56} color={colors.accent} style={styles.icon} />
        <Text style={styles.cardTitle}>Аналитика в разработке</Text>
        <Text style={styles.cardDesc}>
          Этот раздел будет показывать статистику вашей работы и прогресс подопечных на основе реальных данных.
        </Text>

        <View style={styles.featureList}>
          {features.map((feature, index) => (
            <View key={index} style={[styles.featureItem, index === features.length - 1 && { borderBottomWidth: 0 }]}>
              <View style={styles.featureIcon}>
                <MaterialCommunityIcons name={feature.icon} size={20} color={colors.accent} />
              </View>
              <View style={styles.featureText}>
                <Text style={styles.featureLabel}>{feature.label}</Text>
                <Text style={styles.featureDesc}>{feature.desc}</Text>
              </View>
            </View>
          ))}
        </View>
      </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default ProgressScreen;