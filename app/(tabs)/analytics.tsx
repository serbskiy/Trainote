import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useTheme } from '../../src/hooks/useTheme';
import { Text } from '../../src/components/Text';

const AnalyticsScreen: React.FC = () => {
  const { colors, spacing, typography } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text variant="h1" style={styles.title}>Аналитика</Text>
      <Text style={styles.placeholder}>Функционал аналитики будет реализован здесь</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    marginBottom: spacing.md,
  },
  placeholder: {
    marginTop: spacing.md,
  },
});

export default AnalyticsScreen;