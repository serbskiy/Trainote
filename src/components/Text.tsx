/**
 * Text Component
 * Consistent text styling with theme integration
 */

import React from 'react';
import { Text, TextStyle, StyleSheet } from 'react-native';
import { useTheme } from '../hooks/useTheme';

export type TextVariant =
  | 'h1'
  | 'h2'
  | 'h3'
  | 'h4'
  | 'bodyLarge'
  | 'body'
  | 'bodySmall'
  | 'labelLarge'
  | 'label'
  | 'labelSmall'
  | 'caption'
  | 'overline'
  | 'button'
  | 'number'
  | 'numberLarge';

interface TextProps {
  children: React.ReactNode;
  variant?: TextVariant;
  color?: 'primary' | 'secondary' | 'tertiary' | 'inverse' | 'accent' | 'success' | 'warning' | 'error';
  weight?: 'regular' | 'medium' | 'semibold' | 'bold';
  align?: 'auto' | 'left' | 'center' | 'right' | 'justify';
  numberOfLines?: number;
  ellipsizeMode?: 'head' | 'middle' | 'tail' | 'clip';
  style?: TextStyle;
  testID?: string;
}

const TextComponent = React.forwardRef<Text, TextProps>(
  ({
    children,
    variant = 'body',
    color = 'primary',
    weight,
    align = 'auto',
    numberOfLines,
    ellipsizeMode = 'tail',
    style,
    testID,
  }, ref) => {
    const { colors, typography } = useTheme();

    const variantStyle = typography.styles[variant];
    const weightValue = weight ? typography.fontWeights[weight] : variantStyle.fontWeight;

    const colorMap = {
      primary: colors.textPrimary,
      secondary: colors.textSecondary,
      tertiary: colors.textTertiary,
      inverse: colors.textInverse,
      accent: colors.accent,
      success: colors.success,
      warning: colors.warning,
      error: colors.error,
    };

    return (
      <Text
        ref={ref}
        style={[
          styles.base,
          variantStyle,
          {
            color: colorMap[color],
            fontWeight: weightValue,
            fontFamily: typography.fonts[weight || 'regular'],
            textAlign: align,
            letterSpacing: variantStyle.letterSpacing,
          },
          style,
        ]}
        numberOfLines={numberOfLines}
        ellipsizeMode={ellipsizeMode}
        testID={testID}
      >
        {children}
      </Text>
    );
  }
);

TextComponent.displayName = 'Text';

const styles = StyleSheet.create({
  base: {
    fontFamily: 'System',
  },
});

export { TextComponent as Text };