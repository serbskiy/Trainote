/**
 * Today Screen
 * Main screen showing today's schedule with demo data.
 */

import React from 'react';
import { View, FlatList, StyleSheet, RefreshControl, SafeAreaView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/hooks/useTheme';
import { MOCK_WORKOUTS } from '@/utils';
import { Card } from '@/components/Card';
import { Avatar } from '@/components/Avatar';
import { Badge } from '@/components/Badge';
import { Text } from '@/components/Text';

const TodayScreen: React.FC = () => {
  const { colors, spacing, typography } = useTheme();
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = React.useState(false);

  // Filter workouts for the current date (demo uses static date strings)
  const today = new Date().toISOString().split('T')[0];
  const todayWorkouts = MOCK_WORKOUTS.filter((w) => w.date === today);

  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 800);
  };

  const renderWorkout = (workout: typeof MOCK_WORKOUTS[0]) => (
    <Card style={styles.card} key={workout.id} testID={`workout-${workout.id}`}>
      <View style={styles.row}>
        <Avatar name={workout.clientName} size="sm" />
        <View style={styles.info}>
          <Text style={styles.client}>{workout.clientName}</Text>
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
      paddingTop: insets.top,
      paddingBottom: insets.bottom,
      paddingHorizontal: spacing.md,
    },
    header: {
      marginBottom: spacing.lg,
      paddingTop: Math.max(insets.top - spacing.md, 0), // Ensure header is below status bar
    },
    title: {
      ...typography.styles.h1,
      color: colors.textPrimary,
    },
    date: {
      ...typography.styles.caption,
      color: colors.textTertiary,
    },
    card: {
      marginBottom: spacing.md,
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
      ...typography.styles.body,
      color: colors.textPrimary,
    },
    time: {
      ...typography.styles.caption,
      color: colors.textSecondary,
    },
  });

  return (
    <SafeAreaView style={styles.container}>
      <FlatList
        data={todayWorkouts}
        renderItem={({ item }) => renderWorkout(item)}
        keyExtractor={(i) => i.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.accent]} />}
        contentContainerStyle={{ paddingBottom: spacing.xl }}
      >
        <View style={styles.header}>
          <Text variant="h1" style={styles.title}>Сегодня</Text>
          <Text variant="caption" style={styles.date}>
            {new Date().toLocaleDateString('ru-RU', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </Text>
        </View>
      </FlatList>
    </SafeAreaView>
  );
};

export default TodayScreen;