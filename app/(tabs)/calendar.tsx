/**
 * Calendar Screen
 * Shows date selection, scheduled workouts for the selected date, and option to add workout
 */

import React, { useState } from 'react';
import { View, FlatList, StyleSheet, TouchableOpacity, Modal, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { localDateKey, sessionCount } from '@/utils/calendarDate';
import type { Workout } from '@/db/database';
import { useTheme } from '@/hooks/useTheme';
import { useWorkouts } from '@/hooks/useWorkouts';
import { useClients } from '@/hooks/useClients';
import { Text } from '@/components/Text';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { Avatar } from '@/components/Avatar';
import { Badge } from '@/components/Badge';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const CalendarScreen: React.FC = () => {
  const { colors, spacing, typography } = useTheme();

  // Format current date as YYYY-MM-DD
  const todayStr = localDateKey(new Date());
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [modalVisible, setModalVisible] = useState(false);

  // Form state for new workout
  const { clients, loading: clientsLoading, error: clientsError } = useClients();
  const [selectedClientId, setSelectedClientId] = useState<string>(clients[0]?.id || '');
  const [time, setTime] = useState('10:00');
  const [duration, setDuration] = useState('60');
  const [workoutType, setWorkoutType] = useState('Силовая');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const { workouts, addWorkout, refresh } = useWorkouts(selectedDate);

  // Generate next 7 days for quick selection
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    const dateString = localDateKey(d);
    const dayName = d.toLocaleDateString('ru-RU', { weekday: 'short' });
    const dayNum = d.getDate();
    return { dateString, dayName, dayNum };
  });

  const handleOpenAdd = () => {
    if (clientsLoading) { alert('Подопечные загружаются. Попробуйте ещё раз.'); return; }
    if (clientsError) { alert('Не удалось загрузить подопечных.'); return; }
    if (clients.length === 0) {
      alert('Сначала добавьте хотя бы одного подопечного в разделе «Подопечные»');
      return;
    }
    if (!clients.some(c => c.id === selectedClientId) && clients[0]) {
      setSelectedClientId(clients[0].id);
    }
    setModalVisible(true);
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!clients.some(c => c.id === selectedClientId)) errs.client = 'Выберите подопечного';
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time.trim())) errs.time = 'Введите время в формате ЧЧ:ММ';
    if (!Number.isSafeInteger(Number(duration)) || Number(duration) <= 0) errs.duration = 'Укажите длительность в минутах';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleCreateWorkout = async () => {
    if (validate()) {
      try {
        await addWorkout({
          clientId: selectedClientId,
          date: selectedDate,
          time: time.trim(),
          duration: Number(duration),
          type: workoutType.trim() || undefined,
          notes: notes.trim() || undefined,
          completed: 0,
        });
        if (refresh) await refresh();
        setModalVisible(false);
        setNotes('');
      } catch (e) {
        alert('Ошибка создания тренировки: ' + (e instanceof Error ? e.message : 'Неизвестная ошибка'));
      }
    }
  };

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      paddingHorizontal: spacing.md,
      paddingTop: spacing.md,
      paddingBottom: spacing.sm,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    title: {
      ...typography.styles.h1,
      fontSize: 28,
      lineHeight: 36,
      flex: 1,
      minWidth: 0,
      color: colors.textPrimary,
    },
    dateRow: {
      flexDirection: 'row',
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      gap: spacing.xs,
    },
    dayCard: {
      flex: 1,
      alignItems: 'center',
      paddingVertical: spacing.sm,
      paddingHorizontal: 4,
      borderRadius: spacing.radius.lg,
      backgroundColor: colors.surface,
      borderWidth: spacing.borderWidth.hairline,
      borderColor: colors.border,
    },
    dayCardActive: {
      backgroundColor: colors.accent,
      borderColor: colors.accent,
    },
    dayName: {
      fontSize: 12,
      fontWeight: '500',
      color: colors.textSecondary,
      textTransform: 'uppercase',
    },
    dayNameActive: {
      color: '#FFFFFF',
    },
    dayNum: {
      fontSize: 16,
      fontWeight: '700',
      color: colors.textPrimary,
      marginTop: 2,
    },
    dayNumActive: {
      color: '#FFFFFF',
    },
    sectionHeader: {
      paddingHorizontal: spacing.md,
      marginTop: spacing.md,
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
    listContent: {
      paddingHorizontal: spacing.md,
      paddingBottom: spacing.xl,
    },
    card: {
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
    clientName: {
      fontSize: 15,
      fontWeight: '600',
      color: colors.textPrimary,
    },
    workoutDetails: {
      fontSize: 13,
      color: colors.textSecondary,
      marginTop: 2,
    },
    emptyState: {
      alignItems: 'center',
      paddingVertical: spacing['3xl'],
    },
    emptyTitle: {
      fontSize: 17,
      fontWeight: '600',
      color: colors.textPrimary,
      marginTop: spacing.md,
      marginBottom: spacing.xs,
    },
    emptyDesc: {
      fontSize: 14,
      color: colors.textTertiary,
      textAlign: 'center',
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.5)',
      justifyContent: 'flex-end',
    },
    modalContainer: {
      backgroundColor: colors.background,
      borderTopLeftRadius: spacing.radius.xl,
      borderTopRightRadius: spacing.radius.xl,
      maxHeight: '90%',
      width: '100%',
    },
    modalHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.md,
      paddingTop: spacing.md,
      paddingBottom: spacing.sm,
      borderBottomWidth: spacing.borderWidth.hairline,
      borderBottomColor: colors.divider,
    },
    modalTitle: {
      fontSize: 18,
      fontWeight: '600',
      color: colors.textPrimary,
    },
    modalContent: {
      padding: spacing.md,
      gap: spacing.md,
    },
    clientSelectLabel: {
      fontSize: 13,
      fontWeight: '500',
      color: colors.textSecondary,
      marginBottom: spacing.xs,
    },
    clientChips: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.xs,
    },
    clientChip: {
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.xs,
      borderRadius: spacing.radius.full,
      backgroundColor: colors.surface,
      borderWidth: spacing.borderWidth.hairline,
      borderColor: colors.border,
    },
    clientChipActive: {
      backgroundColor: colors.accent,
      borderColor: colors.accent,
    },
    clientChipText: {
      fontSize: 14,
      color: colors.textPrimary,
    },
    clientChipTextActive: {
      color: '#FFFFFF',
    },
    modalFooter: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      gap: spacing.sm,
      padding: spacing.md,
      borderTopWidth: spacing.borderWidth.hairline,
      borderTopColor: colors.divider,
    },
  });

  const renderWorkoutItem = ({ item }: { item: Workout }) => {
    const client = clients.find(c => c.id === item.clientId);
    return (
      <Card style={styles.card}>
        <View style={styles.row}>
          <Avatar name={client?.name || 'Клиент'} size="sm" color={client?.avatarColor} />
          <View style={styles.info}>
            <Text style={styles.clientName}>{client?.name || 'Неизвестный подопечный'}</Text>
            <Text style={styles.workoutDetails}>
              {item.time} • {item.type || 'Тренировка'} ({item.duration} мин)
            </Text>
            {item.notes ? <Text style={{ fontSize: 12, color: colors.textTertiary, marginTop: 2 }}>{item.notes}</Text> : null}
          </View>
          <Badge variant="accent" size="sm">{item.duration} мин</Badge>
        </View>
      </Card>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Text style={styles.title}>Календарь</Text>
        <Button variant="primary" size="sm" title="+ Занятие" onPress={handleOpenAdd} />
      </View>

      {/* Date Selector Row */}
      <View style={styles.dateRow}>
        {days.map((d) => {
          const isActive = selectedDate === d.dateString;
          return (
            <TouchableOpacity
              key={d.dateString}
              style={[styles.dayCard, isActive && styles.dayCardActive]}
              onPress={() => setSelectedDate(d.dateString)}
              activeOpacity={0.8}
            >
              <Text style={[styles.dayName, isActive && styles.dayNameActive]}>{d.dayName}</Text>
              <Text style={[styles.dayNum, isActive && styles.dayNumActive]}>{d.dayNum}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>
          Занятия на {new Date(selectedDate + 'T12:00:00').toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}
        </Text>
        <Text style={{ fontSize: 13, color: colors.textTertiary }}>{sessionCount(workouts.length)}</Text>
      </View>

      <FlatList
        data={workouts}
        renderItem={renderWorkoutItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <MaterialCommunityIcons name="calendar-blank-outline" size={56} color={colors.textTertiary} />
            <Text style={styles.emptyTitle}>Нет занятий</Text>
            <Text style={styles.emptyDesc}>На этот день тренировки не запланированы</Text>
          </View>
        }
      />

      {/* Add Workout Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent={true} onRequestClose={() => setModalVisible(false)}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setModalVisible(false)}>
          <TouchableOpacity activeOpacity={1} style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Новое занятие</Text>
              <Button variant="ghost" size="sm" title="Отмена" onPress={() => setModalVisible(false)} />
            </View>
            <ScrollView contentContainerStyle={styles.modalContent}>
              <View>
                <Text style={styles.clientSelectLabel}>Подопечный *</Text>
                <View style={styles.clientChips}>
                  {clients.map(c => {
                    const isSelected = selectedClientId === c.id;
                    return (
                      <TouchableOpacity
                        key={c.id}
                        style={[styles.clientChip, isSelected && styles.clientChipActive]}
                        onPress={() => setSelectedClientId(c.id)}
                      >
                        <Text style={[styles.clientChipText, isSelected && styles.clientChipTextActive]}>
                          {c.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
                {errors.client ? <Text style={{ color: colors.error, fontSize: 12, marginTop: 4 }}>{errors.client}</Text> : null}
              </View>

              <Input
                label="Время (например, 10:00) *"
                value={time}
                onChangeText={setTime}
                placeholder="10:00"
                error={errors.time}
              />

              <Input
                label="Длительность (минут) *"
                value={duration}
                onChangeText={setDuration}
                placeholder="60"
                keyboardType="numeric"
                error={errors.duration}
              />

              <Input
                label="Тип тренировки"
                value={workoutType}
                onChangeText={setWorkoutType}
                placeholder="Силовая, Кардио, Йога..."
              />

              <Input
                label="Заметки"
                value={notes}
                onChangeText={setNotes}
                placeholder="Программа, акцент упражнений..."
              />
            </ScrollView>
            <View style={styles.modalFooter}>
              <Button variant="secondary" title="Отмена" onPress={() => setModalVisible(false)} />
              <Button variant="primary" title="Создать" onPress={handleCreateWorkout} />
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
};

export default CalendarScreen;
