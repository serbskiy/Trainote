import React from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@/hooks/useTheme';
import { Text } from '@/components/Text';

const AnalyticsScreen: React.FC = () => {
  const { colors, spacing, typography } = useTheme();

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
      paddingHorizontal: spacing.md,
    },
    title: {
      marginBottom: spacing.md,
      paddingTop: spacing.md,
    },
    placeholder: {
      marginTop: spacing.md,
    },
  });

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <Text variant="h1" style={styles.title}>Аналитика</Text>
      <Text variant="body" color="tertiary" style={styles.placeholder}>Функционал аналитики будет реализован здесь</Text>
    </SafeAreaView>
  );
};

export default AnalyticsScreen;