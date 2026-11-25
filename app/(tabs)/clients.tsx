import React from 'react';
import { View, FlatList, StyleSheet } from 'react-native';
import { useTheme } from '../../src/hooks/useTheme';
import { MOCK_CLIENTS } from '../../src/utils';
import { Card } from '../../src/components/Card';
import { Text } from '../../src/components/Text';
import { Avatar } from '../../src/components/Avatar';

const ClientsScreen: React.FC = () => {
  const { colors, spacing, typography } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text variant="h1" style={styles.title}>Подопечные</Text>
      <FlatList
        data={MOCK_CLIENTS}
        renderItem={({ item }) => (
          <Card style={styles.card}>
            <View style={styles.row}>
              <Avatar name={item.name} size="md" />
              <View style={styles.info}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.goal} numberOfLines={1}>{item.goal}</Text>
              </View>
            </View>
          </Card>
        )}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: spacing['2xl'],
  },
  title: {
    paddingHorizontal: spacing.md,
    marginBottom: spacing.lg,
  },
  list: {
    padding: spacing.md,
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

export default ClientsScreen;