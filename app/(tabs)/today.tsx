/**
 * Today Screen
 * Main screen showing today’s schedule with demo data.
 */

import React from 'react';
import { View, FlatList, ScrollView, StyleSheet, RefreshControl } from 'react-native';
import { useTheme } from '../../hooks/useTheme';
import { MOCK_WORKOUTS } from '../../utils';
import { Card } from '../../components/Card';
import { Text } from '../../components/Text';
import { Avatar } from '../../components/Avatar';
import { Badge } from '../../components/Badge';

// Simple Today screen displaying list of today’s workouts
const TodayScreen: React.FC = () => {
  const { colors, spacing, typography } = useTheme();
  const [refreshing, setRefreshing] = React.useState(false);

  // Filter workouts for the current date (demo uses static date strings)
  const today = new Date().toISOString().split('T')[0];
  const todayWorkouts = MOCK_WORKOUTS.filter((w) => w.date === today);

  const onRefresh = () => {
    setRefreshing(true);
    // In a real app we would reload data here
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

  const renderEmpty = () => (
    <View style={styles.empty}>
      <Text style={styles.emptyText}>Сегодня нет запланированных тренировок</Text>
    </View>
  );

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.accent]} />}
    >
      <View style={styles.header}>
        <Text style={styles.title}>Сегодня</Text>
        <Text style={styles.date}>{new Date().toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</Text>
      </View>
      {todayWorkouts.length > 0 ? (
        <FlatList data={todayWorkouts} renderItem={({ item }) => renderWorkout(item)} keyExtractor={(i) => i.id} />
      ) : (
        renderEmpty()
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: spacing.md,
  },
  header: {
    marginBottom: spacing.lg,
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
  empty: {
    marginTop: spacing['2xl'],
    alignItems: 'center',
  },
  emptyText: {
    ...typography.styles.body,
    color: colors.textSecondary,
  },
});

export default TodayScreen;