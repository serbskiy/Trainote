import React, { useCallback, useState } from 'react';
import { ScrollView, View, TouchableOpacity } from 'react-native';
import {Alert} from '@/utils/platformAlert';
import { useFocusEffect, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/useTheme';
import { Text } from '@/components/Text';
import { Button } from '@/components/Button';
import { HelpButton } from '@/components/HelpButton';
import { getNotifications, markNotificationRead, type Notification } from '@/db/database';

export default function NotificationsScreen() {
  const router = useRouter();
  const { colors, spacing } = useTheme();
  const [items, setItems] = useState<Notification[] | null>(null);
  const [error, setError] = useState(false);
  useFocusEffect(useCallback(() => {
    let active = true;
    void getNotifications().then(data => {
      if (active) { setItems(data); setError(false); }
    }, () => { if (active) setError(true); });
    return () => { active = false; };
  }, []));
  const read = async (id: string) => {
    try {
      await markNotificationRead(id);
      setItems(prev => prev?.map(n => n.id === id ? { ...n, read: 1 } : n) ?? null);
    } catch { Alert.alert('Не удалось отметить уведомление'); }
  };
  return <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
    <ScrollView contentContainerStyle={{ padding: spacing.md, gap: spacing.md }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text variant="h2" style={{flex:1,minWidth:0}}>Уведомления</Text><HelpButton topic="notifications"/>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Назад" onPress={() => router.canGoBack() ? router.back() : router.replace('/(tabs)/home')} style={{ padding: spacing.sm }}><MaterialCommunityIcons name="close" size={26} color={colors.textPrimary} /></TouchableOpacity>
      </View>
      <Button title="Настройки уведомлений" variant="secondary" onPress={()=>router.push('/notification-settings')}/>
      {error ? <Text color="error">Не удалось загрузить уведомления</Text> : !items ? <Text>Загрузка…</Text> : items.length === 0 ? <View style={{ alignItems: 'center', gap: spacing.sm, padding: spacing.lg }}>
        <MaterialCommunityIcons name="bell-outline" size={44} color={colors.textSecondary} />
        <Text variant="h3">Уведомлений пока нет</Text>
        <Text align="center" color="secondary">Системные напоминания приходят на телефон. Проверьте их в настройках уведомлений.</Text>
      </View> : items.map(n => <TouchableOpacity key={n.id} onPress={() => void read(n.id)} accessibilityRole="button" style={{ backgroundColor: colors.surface, borderRadius: spacing.radius.lg, padding: spacing.md, gap: spacing.xs }}>
        <Text weight="semibold">{n.title}</Text><Text color="secondary">{n.body}</Text><Text variant="caption" color="accent">{n.read ? 'Прочитано' : 'Новое · отметить прочитанным'}</Text>
      </TouchableOpacity>)}
    </ScrollView>
  </SafeAreaView>;
}
