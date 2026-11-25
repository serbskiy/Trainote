import React from 'react';
import { View, StyleSheet, SafeAreaView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/hooks/useTheme';
import { Text } from '@/components/Text';

const AnalyticsScreen: React.FC = () => {
  const { colors, spacing, typography } = useTheme();
  const insets = useSafeAreaInsets();

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
      paddingTop: insets.top,
      paddingBottom: insets.bottom,
      paddingHorizontal: spacing.md,
    },
    title: {
      marginBottom: spacing.md,
    },
    placeholder: {
      marginTop: spacing.md,
    },
  });

  return (
    <SafeAreaView style={styles.container}>
      <Text variant="h1" style={styles.title}>Аналитика</Text>
      <Text variant="body" color="tertiary" style={styles.placeholder}>Функционал аналитики будет реализован здесь</Text>
    </SafeAreaView>
  );
};

export default AnalyticsScreen;