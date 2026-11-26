import React from 'react';
import { View, ScrollView, StyleSheet, RefreshControl, TouchableOpacity, useWindowDimensions, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/useTheme';
import { useSchedule } from '@/hooks/useSchedule';
import { EVENT_KINDS, EVENT_STATUSES } from '@/utils/schedule';
import { localDateKey } from '@/utils/calendarDate';
import { Text } from '@/components/Text';
import { Button } from '@/components/Button';
import { Avatar } from '@/components/Avatar';
import { TourAnchor } from '@/components/GuidedTour';

export default function HomeScreen() {
  const router = useRouter();
  const {width}=useWindowDimensions();const desktop=Platform.OS==='web'&&width>=1050;
  const { colors, spacing } = useTheme();
  const { events: workouts, loading, error, refresh } = useSchedule(localDateKey(new Date()));
  const active = workouts.filter(w => w.status !== 'cancelled' && w.status !== 'no_show');
  const [refreshing, setRefreshing] = React.useState(false);
  const completed = active.filter(w => w.status === 'completed').length;
  const stats = [
    { label: 'Запланировано', value: String(active.length) },
    { label: 'Завершено', value: String(completed) },
    { label: 'Осталось', value: String(active.length - completed) },
    { label: 'Нагрузка', value: active.reduce((sum, w) => sum + w.duration, 0) + ' мин' },
  ];
  const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    content: { padding: desktop?28:spacing.md, paddingBottom: spacing.xl, gap: spacing.md, width:'100%', maxWidth:1200, alignSelf:'center' },
    header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding:12,borderRadius:20,backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border },
    heading: { flex: 1, minWidth: 0 },
    logo: { fontSize: 28, lineHeight: 36, fontWeight: '700', letterSpacing: -0.5 },
    date: { fontSize: 13, lineHeight: 19, color: colors.textSecondary, marginTop: 3 },
    icon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface, borderWidth: spacing.borderWidth.hairline, borderColor: colors.border },
    statsRow: { flexDirection: 'row', gap: spacing.sm },
    stat: { flex: 1, minWidth: 0, padding: desktop?20:spacing.sm + 4, backgroundColor: colors.surface, borderRadius: spacing.radius.lg, borderWidth: spacing.borderWidth.hairline, borderColor: colors.border },
    label: { fontSize: 12, color: colors.textSecondary },
    value: { fontSize: 21, lineHeight: 28, fontWeight: '700', marginTop: 3 },
    actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
    section: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    event: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center', padding: spacing.md, backgroundColor: colors.surface, borderRadius: spacing.radius.lg },
    empty: { padding: spacing.lg, alignItems: 'center', gap: spacing.sm, backgroundColor: colors.surface, borderRadius: spacing.radius.lg },
  });
  const onRefresh = async () => {
    setRefreshing(true);
    try { await refresh?.(); } finally { setRefreshing(false); }
  };
  return (
    <SafeAreaView style={styles.root} edges={['top', 'left', 'right']}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content} contentInsetAdjustmentBehavior="never" refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />}>
        <View style={styles.header}>
          <View style={styles.heading}>
            <View style={{flexDirection:'row',alignItems:'center',gap:8,flexWrap:'wrap'}}><View style={{width:34,height:34,borderRadius:11,backgroundColor:colors.accent,alignItems:'center',justifyContent:'center'}}><MaterialCommunityIcons name="dumbbell" size={22} color={colors.textInverse}/></View><Text style={[styles.logo,{fontSize:23,lineHeight:30}]}>Trainote</Text></View>
            <Text variant="caption" color="accent">Ассистент тренера</Text>
            <Text style={styles.date}>{new Date().toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' })}</Text>
          </View>
          <TourAnchor id="controls" style={{flexDirection:'row',gap:spacing.sm}}><TouchableOpacity style={styles.icon} accessibilityRole="button" accessibilityLabel="Уведомления" onPress={() => router.push('/notifications')}>
            <MaterialCommunityIcons name="bell-outline" size={23} color={colors.textPrimary} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.icon} accessibilityRole="button" accessibilityLabel="Настройки" onPress={() => router.push('/settings')}>
            <MaterialCommunityIcons name="cog-outline" size={23} color={colors.textPrimary} />
          </TouchableOpacity></TourAnchor>
        </View>
        <TourAnchor id="workday" style={{gap:spacing.md}}><Text variant="h3">Рабочий день</Text>
        {(desktop?[stats]:[stats.slice(0, 2), stats.slice(2, 4)]).map((group, i) => (
          <View key={i} style={styles.statsRow}>
            {group.map(stat => <View key={stat.label} style={styles.stat}><Text style={styles.label}>{stat.label}</Text><Text style={styles.value}>{loading || error ? '—' : stat.value}</Text></View>)}
          </View>
        ))}</TourAnchor>
        <View style={styles.actions}>
          <Button size="sm" variant="primary" title="+ Занятие" onPress={() => router.navigate('/(tabs)/calendar')} />
          <Button size="sm" variant="secondary" title="Записать тренировку" onPress={() => router.push('/journal-edit')} />
          <Button size="sm" variant="secondary" title="Подопечные" onPress={() => router.navigate('/(tabs)/clients')} />
        </View>
        <View style={styles.section}>
          <Text variant="h3">Расписание</Text>
          <TouchableOpacity accessibilityRole="button" onPress={() => router.navigate('/(tabs)/calendar')}><Text color="accent">Календарь</Text></TouchableOpacity>
        </View>
        {loading ? <Text color="secondary">Загрузка…</Text> : error ? <Text color="error">Не удалось загрузить расписание</Text> : workouts.length === 0 ? (
          <View style={styles.empty}>
            <MaterialCommunityIcons name="calendar-blank-outline" size={36} color={colors.textSecondary} />
            <Text variant="h4">Расписание пусто</Text>
            <Text color="secondary" align="center">Добавьте первое занятие в календаре</Text>
          </View>
        ) : workouts.map(workout => {
          const name = workout.participants.map(p => p.name).join(', ') || workout.title;
          return <View key={workout.id} style={styles.event}>
            <Avatar name={name} size="sm" />
            <View style={{ flex: 1, minWidth: 0 }}><Text weight="medium" numberOfLines={2}>{name}</Text><Text color="secondary" variant="caption">{workout.time} · {EVENT_KINDS[workout.kind]} · {EVENT_STATUSES[workout.status]}</Text></View>
            <Text color="secondary">{workout.duration} мин</Text>
          </View>;
        })}
      </ScrollView>
    </SafeAreaView>
  );
}
