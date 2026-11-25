/**
 * Input Component
 * Text input with label, error state, and icon support
 */

import React from 'react';
import { View, Text, TextInput, ViewStyle, TextStyle, StyleSheet } from 'react-native';
import { useTheme } from '../hooks/useTheme';

interface InputProps {
  value: string;
  onChangeText: (text: string) => void;
  label?: string;
  placeholder?: string;
  error?: string;
  helperText?: string;
  secureTextEntry?: boolean;
  keyboardType?: TextInput['keyboardType'];
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  disabled?: boolean;
  required?: boolean;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  style?: ViewStyle;
  testID?: string;
}

const Input = React.forwardRef<TextInput, InputProps>(
  ({
    value,
    onChangeText,
    label,
    placeholder,
    error,
    helperText,
    secureTextEntry = false,
    keyboardType = 'default',
    leftIcon,
    rightIcon,
    disabled = false,
    required = false,
    autoCapitalize = 'sentences',
    style,
    testID,
  }, ref) => {
    const { colors, spacing, typography } = useTheme();

    const hasError = !!error;
    const borderColor = hasError ? colors.error : disabled ? colors.border : colors.borderStrong;
    const backgroundColor = disabled ? colors.surfaceElevated : colors.surface;

    return (
      <View style={[styles.container, style]} testID={testID ? `${testID}-container` : undefined}>
        {label && (
          <View style={styles.labelContainer}>
            <Text
              style={[
                styles.label,
                { color: colors.textSecondary, fontSize: typography.fontSizes.sm },
              ]}
            >
              {label} {required && <Text style={{ color: colors.error }}>*</Text>}
            </Text>
          </View>
        )}
        <View
          style={[
            styles.inputWrapper,
            {
              backgroundColor,
              borderColor,
              borderWidth: spacing.borderWidth.thin,
              borderRadius: spacing.radius.md,
            },
          ]}
        >
          {leftIcon && <View style={styles.iconWrapper}>{leftIcon}</View>}
          <TextInput
            ref={ref}
            value={value}
            onChangeText={onChangeText}
            placeholder={placeholder}
            placeholderTextColor={colors.textTertiary}
            secureTextEntry={secureTextEntry}
            keyboardType={keyboardType}
            autoCapitalize={autoCapitalize}
            disabled={disabled}
            style={[
              styles.input,
              {
                color: disabled ? colors.textTertiary : colors.textPrimary,
                fontSize: typography.fontSizes.base,
                fontFamily: typography.fonts.regular,
                paddingLeft: leftIcon ? 0 : undefined,
                paddingRight: rightIcon ? 0 : undefined,
                flex: 1,
              },
            ]}
            testID={testID}
            accessibilityState={{ invalid: hasError }}
            accessibilityLabel={label}
          />
          {rightIcon && <View style={styles.iconWrapper}>{rightIcon}</View>}
        </View>
        {(error || helperText) && (
          <Text
            style={[
              styles.helperText,
              {
                color: hasError ? colors.error : colors.textTertiary,
                fontSize: typography.fontSizes.xs,
                marginTop: spacing[1],
              },
            ]}
          >
            {error || helperText}
          </Text>
        )}
      </View>
    );
  }
);

Input.displayName = 'Input';

const styles = StyleSheet.create({
  container: {
    gap: 4,
  },
  labelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  label: {
    fontWeight: '500',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconWrapper: {
    paddingHorizontal: 12,
  },
  input: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 16,
    minHeight: 48,
  },
  helperText: {
    marginLeft: 2,
  },
});

export { Input };