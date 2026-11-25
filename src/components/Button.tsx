/**
 * Button Component
 * Multiple variants, sizes, and states
 */

import React from 'react';
import { View, Text, TouchableOpacity, ViewStyle, TextStyle, StyleSheet } from 'react-native';
import { useTheme } from '../hooks/useTheme';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  style?: ViewStyle;
  testID?: string;
}

const Button = React.forwardRef<TouchableOpacity, ButtonProps>(
  ({
    title,
    onPress,
    variant = 'primary',
    size = 'md',
    disabled = false,
    loading = false,
    fullWidth = false,
    leftIcon,
    rightIcon,
    style,
    testID,
  }, ref) => {
    const { colors, spacing, typography } = useTheme();

    const isDisabled = disabled || loading;

    // Variant styles
    const variantStyles: Record<ButtonVariant, { bg: string; text: string; border: string }> = {
      primary: { bg: colors.accent, text: colors.textInverse, border: colors.accent },
      secondary: { bg: colors.surfaceElevated, text: colors.textPrimary, border: colors.borderStrong },
      outline: { bg: 'transparent', text: colors.accent, border: colors.accent },
      ghost: { bg: 'transparent', text: colors.textPrimary, border: 'transparent' },
      danger: { bg: colors.error, text: colors.textInverse, border: colors.error },
    };

    // Size styles
    const sizeStyles: Record<ButtonSize, { px: number; py: number; fontSize: number; gap: number; borderRadius: number }> = {
      sm: { px: 16, py: 10, fontSize: typography.fontSizes.sm, gap: 6, borderRadius: spacing.radius.md },
      md: { px: 24, py: 14, fontSize: typography.fontSizes.base, gap: 8, borderRadius: spacing.radius.lg },
      lg: { px: 32, py: 18, fontSize: typography.fontSizes.lg, gap: 10, borderRadius: spacing.radius.xl },
    };

    const v = variantStyles[variant];
    const s = sizeStyles[size];

    return (
      <TouchableOpacity
        ref={ref}
        style={[
          styles.container,
          {
            backgroundColor: isDisabled ? colors.border : v.bg,
            borderColor: isDisabled ? colors.border : v.border,
            borderWidth: variant === 'outline' || variant === 'secondary' ? spacing.borderWidth.thin : 0,
            borderRadius: s.borderRadius,
            paddingHorizontal: s.px,
            paddingVertical: s.py,
            width: fullWidth ? '100%' : undefined,
            opacity: isDisabled ? 0.6 : 1,
          },
          style,
        ]}
        onPress={onPress}
        disabled={isDisabled}
        activeOpacity={0.85}
        testID={testID}
        accessibilityState={{ disabled: isDisabled }}
      >
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator color={variant === 'primary' || variant === 'danger' ? colors.textInverse : colors.accent} size="small" />
          </View>
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: s.gap }}>
            {leftIcon && <View style={styles.icon}>{leftIcon}</View>}
            <Text
              style={[
                styles.text,
                {
                  color: isDisabled ? colors.textTertiary : v.text,
                  fontSize: s.fontSize,
                  fontWeight: typography.fontWeights.semibold,
                  fontFamily: typography.fonts.semibold,
                },
              ]}
            >
              {title}
            </Text>
            {rightIcon && <View style={styles.icon}>{rightIcon}</View>}
          </View>
        )}
      </TouchableOpacity>
    );
  }
);

Button.displayName = 'Button';

// Simple activity indicator
const ActivityIndicator = ({ color, size }: { color: string; size: 'small' | 'large' }) => (
  <View style={styles.spinner} testID="activity-indicator" />
);

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    textAlign: 'center',
  },
  icon: {
    flexShrink: 0,
  },
  loadingContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  spinner: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: 'transparent',
  },
});

export { Button };