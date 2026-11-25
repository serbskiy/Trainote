import React from 'react';
import { View, FlatList, StyleSheet, SafeAreaView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/hooks/useTheme';
import { MOCK_CLIENTS } from '@/utils';
import { Card } from '@/components/Card';
import { Text } from '@/components/Text';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { useClients } from '@/hooks/useClients';

const EmptyState: React.FC = () => {
  const { spacing, colors } = useTheme();
  return (
    <View style={{ alignItems: 'center', paddingTop: spacing['3xl'] }}>
      <Text variant="body" color="tertiary">Подопечных пока нет</Text>
      <Text variant="caption" color="tertiary" style={{ marginTop: spacing.xs }}>
        Нажмите «+ Добавить», чтобы создать первого
      </Text>
    </View>
  );
};

const ClientsScreen: React.FC = () => {
  const { colors, spacing, typography } = useTheme();
  const insets = useSafeAreaInsets();
  const { clients, loading } = useClients();

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
      paddingTop: insets.top,
      paddingBottom: insets.bottom,
    },
    header: {
      paddingHorizontal: spacing.md,
      paddingTop: Math.max(insets.top - spacing.md, 0),
      marginBottom: spacing.lg,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    title: {
      ...typography.styles.h1,
      color: colors.textPrimary,
    },
    list: {
      padding: spacing.md,
      paddingBottom: spacing.xl,
    },
    card: {
      marginBottom: spacing.md,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    info: {
      marginLeft: spacing.md,
      flex: 1,
    },
    name: {
      ...typography.styles.body,
      color: colors.textPrimary,
    },
    goal: {
      ...typography.styles.caption,
      color: colors.textSecondary,
    },
  });

  // Use database clients if available, otherwise fallback to mock data
  const displayClients = clients.length > 0 ? clients : MOCK_CLIENTS;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text variant="h1" style={styles.title}>Подопечные</Text>
        <Button
          variant="primary"
          size="sm"
          title="+ Добавить"
          onPress={() => {
            // TODO: Open add client modal
          }}
        />
      </View>
      <FlatList
        data={displayClients}
        renderItem={({ item }) => (
          <Card style={styles.card}>
            <View style={styles.row}>
              <Avatar name={item.name} size="md" />
              <View style={styles.info}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.goal} numberOfLines={1}>{item.goal || 'Цель не указана'}</Text>
              </View>
            </View>
          </Card>
        )}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={!loading && clients.length === 0 && MOCK_CLIENTS.length === 0 ? <EmptyState /> : undefined}
      />
    </SafeAreaView>
  );
};

export default ClientsScreen;