import React from 'react';
import { View, Text, TextInput, ViewStyle, StyleSheet } from 'react-native';
import { useFormFocus } from './FormScroll';
import { useTheme } from '../hooks/useTheme';

interface InputProps {
  value: string;
  onChangeText: (text: string) => void;
  label?: string;
  placeholder?: string;
  error?: string;
  helperText?: string;
  secureTextEntry?: boolean;
  keyboardType?: 'default' | 'email-address' | 'numeric' | 'phone-pad' | 'number-pad' | 'decimal-pad' | 'visible-password';
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  disabled?: boolean;
  required?: boolean;
  autoCorrect?: boolean;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  style?: ViewStyle;
  testID?: string;
}

const Input: React.FC<InputProps> = ({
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
  autoCorrect,
  autoCapitalize = 'sentences',
  style,
  testID,
}) => {
  const { colors, spacing, typography } = useTheme();

  const reveal = useFormFocus();
  const [focused,setFocused]=React.useState(false);
  const hasError = !!error;
  const borderColor = hasError ? colors.error : disabled ? colors.border : focused ? colors.accent : colors.borderStrong;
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
          onFocus={()=>{setFocused(true);reveal();}}
          onBlur={()=>setFocused(false)}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textTertiary}
          secureTextEntry={secureTextEntry}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          autoCorrect={autoCorrect}
          editable={!disabled}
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
          accessibilityState={{ disabled }}
          accessibilityLabel={label || placeholder}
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
};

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
    paddingVertical: 12,
    paddingHorizontal: 14,
    minHeight: 48,
  },
  helperText: {
    marginLeft: 2,
  },
});

export { Input };