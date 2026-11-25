/**
 * Card Component
 * Rounded card with elevation, consistent padding
 */

import React from 'react';
import { View, ViewStyle, StyleSheet } from 'react-native';
import { useTheme } from '../hooks/useTheme';

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  elevated?: boolean;
  onPress?: () => void;
  testID?: string;
}

const Card = React.forwardRef<View, CardProps>(
  ({ children, style, padding = 'md', elevated = false, onPress, testID }, ref) => {
    const { spacing, colors } = useTheme();

    const paddingMap = {
      none: 0,
      sm: spacing.cardPaddingSm,
      md: spacing.cardPadding,
      lg: spacing['2xl'],
    };

    return (
      <View
        ref={ref}
        style={[
          styles.container,
          {
            backgroundColor: colors.surface,
            borderRadius: spacing.radius.xl,
            padding: paddingMap[padding],
            ...(elevated ? spacing.shadow.md : spacing.shadow.sm),
            borderWidth: elevated ? 0 : spacing.borderWidth.hairline,
            borderColor: colors.border,
          },
          style,
        ]}
        onPress={onPress}
        accessibilityRole={onPress ? 'button' : undefined}
        testID={testID}
      >
        {children}
      </View>
    );
  }
);

Card.displayName = 'Card';

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
  },
});

export { Card };