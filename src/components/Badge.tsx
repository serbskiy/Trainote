/**
 * Badge Component
 * Small status indicators, counts, labels
 */

import React from 'react';
import { View, Text, ViewStyle, TextStyle, StyleSheet } from 'react-native';
import { useTheme } from '../hooks/useTheme';

export type BadgeVariant = 'default' | 'success' | 'warning' | 'error' | 'accent';
export type BadgeSize = 'sm' | 'md' | 'lg';

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  size?: BadgeSize;
  style?: ViewStyle;
  testID?: string;
}

const Badge = React.forwardRef<View, BadgeProps>(
  ({ children, variant = 'default', size = 'md', style, testID }, ref) => {
    const { colors, spacing, typography } = useTheme();

    const variantColors: Record<BadgeVariant, { bg: string; text: string }> = {
      default: { bg: colors.surfaceElevated, text: colors.textSecondary },
      success: { bg: colors.successLight, text: colors.success },
      warning: { bg: colors.warningLight, text: colors.warning },
      error: { bg: colors.errorLight, text: colors.error },
      accent: { bg: colors.accentLight, text: colors.accent },
    };

    const sizeStyles: Record<BadgeSize, { px: number; py: number; fontSize: number; borderRadius: number }> = {
      sm: { px: 6, py: 2, fontSize: typography.fontSizes.xs, borderRadius: spacing.radius.full },
      md: { px: 8, py: 3, fontSize: typography.fontSizes.xs, borderRadius: spacing.radius.full },
      lg: { px: 10, py: 4, fontSize: typography.fontSizes.sm, borderRadius: spacing.radius.full },
    };

    const v = variantColors[variant];
    const s = sizeStyles[size];

    return (
      <View
        ref={ref}
        style={[
          styles.container,
          {
            backgroundColor: v.bg,
            borderRadius: s.borderRadius,
            paddingHorizontal: s.px,
            paddingVertical: s.py,
          },
          style,
        ]}
        testID={testID}
      >
        <Text
          style={[
            styles.text,
            {
              color: v.text,
              fontSize: s.fontSize,
              fontWeight: typography.fontWeights.semibold,
              fontFamily: typography.fonts.semibold,
            },
          ]}
        >
          {children}
        </Text>
      </View>
    );
  }
);

Badge.displayName = 'Badge';

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    lineHeight: 1,
  },
});

export { Badge };