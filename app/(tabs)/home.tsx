/**
 * Home Screen
 * Main dashboard with logo, date, greeting, notifications, settings, and schedule
 */

import React from 'react';
import { View, FlatList, StyleSheet, RefreshControl, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@/hooks/useTheme';
import { useWorkouts } from '@/hooks/useWorkouts';
import { MOCK_WORKOUTS } from '@/utils';
import { Card } from '@/components/Card';
import { Avatar } from '@/components/Avatar';
import { Badge } from '@/components/Badge';
import { Text } from '@/components/Text';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const HomeScreen: React.FC = () => {
  const { colors, spacing, typography } = useTheme();
  const [refreshing, setRefreshing] = React.useState(false);

  const today = new Date().toISOString().split('T')[0];
  const { workouts: dbWorkouts, loading, refresh } = useWorkouts(today);

  // Combine db workouts with potential mock fallbacks if needed,
  // but for MVP transition we'll use dbWorkouts directly.
  const todayWorkouts = dbWorkouts;

  const onRefresh = async () => {
    setRefreshing(true);
    if (refresh) await refresh();
    setRefreshing(false);
  };

  const renderWorkout = (workout: any) => (
    <Card style={styles.card} key={workout.id} testID={`workout-${workout.id}`}>
      <View style={styles.row}>
        <Avatar name={workout.clientName || 'Client'} size="sm" />
        <View style={styles.info}>
          <Text style={styles.client}>{workout.clientName || 'Unknown'}</Text>
          <Text style={styles.time}>{workout.time}</Text>
        </View>
        <Badge variant="accent" size="sm">
          {workout.duration} мин
        </Badge>
      </View>
    </Card>
  );

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      paddingHorizontal: spacing.md,
      paddingTop: spacing.md,
      paddingBottom: spacing.md,
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
    },
    logoSection: {
      flex: 1,
    },
    logo: {
      fontSize: 28,
      fontWeight: '700',
      color: colors.textPrimary,
      letterSpacing: -0.5,
    },
    date: {
      marginTop: 4,
      fontSize: 14,
      color: colors.textSecondary,
    },
    headerActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
    },
    iconButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.surface,
      borderWidth: spacing.borderWidth.hairline,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    iconButtonIcon: {
      color: colors.textPrimary,
    },
    summary: {
      paddingHorizontal: spacing.md,
      paddingBottom: spacing.lg,
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.sm,
    },
    summaryItem: {
      flex: 1,
      minWidth: '45%',
      backgroundColor: colors.surface,
      borderRadius: spacing.radius.xl,
      padding: spacing.md,
      borderWidth: spacing.borderWidth.hairline,
      borderColor: colors.border,
    },
    summaryLabel: {
      fontSize: 11,
      fontWeight: '500',
      color: colors.textTertiary,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
    },
    summaryValue: {
      marginTop: 2,
      fontSize: 20,
      fontWeight: '700',
      color: colors.textPrimary,
    },
    sectionHeader: {
      paddingHorizontal: spacing.md,
      marginBottom: spacing.sm,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    sectionTitle: {
      fontSize: 17,
      fontWeight: '600',
      color: colors.textPrimary,
    },
    sectionAction: {
      fontSize: 14,
      fontWeight: '500',
      color: colors.accent,
    },
    card: {
      marginHorizontal: spacing.md,
      marginBottom: spacing.sm,
      padding: spacing.md,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    info: {
      flex: 1,
      marginLeft: spacing.sm,
    },
    client: {
      fontSize: 15,
      fontWeight: '500',
      color: colors.textPrimary,
    },
    time: {
      fontSize: 12,
      color: colors.textTertiary,
    },
    listContent: {
      paddingBottom: spacing.xl,
    },
    emptyState: {
      alignItems: 'center',
      paddingVertical: spacing['3xl'],
      paddingHorizontal: spacing.md,
    },
    emptyIcon: {
      marginBottom: spacing.md,
      opacity: 0.5,
    },
    emptyTitle: {
      fontSize: 17,
      fontWeight: '600',
      color: colors.textPrimary,
      textAlign: 'center',
      marginBottom: spacing.xs,
    },
    emptyDesc: {
      fontSize: 14,
      color: colors.textTertiary,
      textAlign: 'center',
    },
  });

  if (todayWorkouts.length === 0) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <View style={styles.logoSection}>
            <Text style={styles.logo}>trainote</Text>
            <Text style={styles.date}>
              {new Date().toLocaleDateString('ru-RU', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </Text>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity style={styles.iconButton} accessibilityLabel="Уведомления">
              <MaterialCommunityIcons name="bell-outline" size={22} color={colors.textPrimary} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.iconButton} accessibilityLabel="Настройки">
              <MaterialCommunityIcons name="cog-outline" size={22} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>
        </View>
        <View style={styles.summary}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>Запланировано</Text>
            <Text style={styles.summaryValue}>0</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>Завершено</Text>
            <Text style={styles.summaryValue}>0</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>Осталось</Text>
            <Text style={styles.summaryValue}>0</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>Нагрузка</Text>
            <Text style={styles.summaryValue}>0 мин</Text>
          </View>
        </View>
        <View style={styles.emptyState}>
          <MaterialCommunityIcons name="calendar-blank-outline" size={64} color={colors.textTertiary} />
          <Text style={styles.emptyTitle}>Расписание пусто</Text>
          <Text style={styles.emptyDesc}>
            Добавьте первое занятие через календарь или быстрые действия
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <View style={styles.logoSection}>
          <Text style={styles.logo}>trainote</Text>
          <Text style={styles.date}>
            {new Date().toLocaleDateString('ru-RU', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity style={styles.iconButton} accessibilityLabel="Уведомления">
            <MaterialCommunityIcons name="bell-outline" size={22} color={colors.textPrimary} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconButton} accessibilityLabel="Настройки">
            <MaterialCommunityIcons name="cog-outline" size={22} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.summary}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>Запланировано</Text>
          <Text style={styles.summaryValue}>{todayWorkouts.length}</Text>
        </View>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>Завершено</Text>
          <Text style={styles.summaryValue}>0</Text>
        </View>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>Осталось</Text>
          <Text style={styles.summaryValue}>{todayWorkouts.length}</Text>
        </View>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>Нагрузка</Text>
          <Text style={styles.summaryValue}>
            {todayWorkouts.reduce((sum, w) => sum + w.duration, 0)} мин
          </Text>
        </View>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Расписание</Text>
        <Text style={styles.sectionAction}>Все</Text>
      </View>

      <FlatList
        data={todayWorkouts}
        renderItem={({ item }) => renderWorkout(item)}
        keyExtractor={(i) => i.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.accent]} />}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <MaterialCommunityIcons name="calendar-blank-outline" size={64} color={colors.textTertiary} />
            <Text style={styles.emptyTitle}>Нет занятий</Text>
            <Text style={styles.emptyDesc}>На выбранный день расписание пусто</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
};

export default HomeScreen;