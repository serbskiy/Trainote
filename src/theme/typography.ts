/**
 * Trainote Typography System
 * Clean, readable, iOS-inspired type scale
 * Using system fonts for performance and native feel
 */

export const typography = {
  // Font families - using system fonts
  fonts: {
    regular: 'System',
    medium: 'System',
    semibold: 'System',
    bold: 'System',
    monospace: 'Menlo',
  },

  // Font weights
  fontWeights: {
    regular: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
  },

  // Font sizes - iOS-style scale
  fontSizes: {
    xs: 12,
    sm: 14,
    base: 16,
    md: 16,
    lg: 18,
    xl: 20,
    '2xl': 24,
    '3xl': 28,
    '4xl': 34,
  },

  // Line heights
  lineHeights: {
    tight: 1.2,
    normal: 1.4,
    relaxed: 1.6,
  },

  // Letter spacing
  letterSpacing: {
    tight: -0.3,
    normal: 0,
    wide: 0.3,
  },

  // Text styles - semantic combinations
  styles: {
    // Headings
    h1: {
      fontSize: 34,
      fontWeight: '700',
      lineHeight: 41,
      letterSpacing: -0.3,
    },
    h2: {
      fontSize: 28,
      fontWeight: '600',
      lineHeight: 34,
      letterSpacing: -0.2,
    },
    h3: {
      fontSize: 22,
      fontWeight: '600',
      lineHeight: 28,
      letterSpacing: -0.1,
    },
    h4: {
      fontSize: 18,
      fontWeight: '600',
      lineHeight: 24,
      letterSpacing: 0,
    },

    // Body
    bodyLarge: {
      fontSize: 18,
      fontWeight: '400',
      lineHeight: 25,
      letterSpacing: 0,
    },
    body: {
      fontSize: 16,
      fontWeight: '400',
      lineHeight: 22,
      letterSpacing: 0,
    },
    bodySmall: {
      fontSize: 14,
      fontWeight: '400',
      lineHeight: 20,
      letterSpacing: 0,
    },

    // UI
    labelLarge: {
      fontSize: 15,
      fontWeight: '500',
      lineHeight: 20,
      letterSpacing: 0.1,
    },
    label: {
      fontSize: 13,
      fontWeight: '500',
      lineHeight: 18,
      letterSpacing: 0.1,
    },
    labelSmall: {
      fontSize: 12,
      fontWeight: '500',
      lineHeight: 16,
      letterSpacing: 0.3,
    },

    // Special
    caption: {
      fontSize: 12,
      fontWeight: '400',
      lineHeight: 16,
      letterSpacing: 0.2,
    },
    overline: {
      fontSize: 10,
      fontWeight: '500',
      lineHeight: 14,
      letterSpacing: 0.5,
      textTransform: 'uppercase' as const,
    },
    button: {
      fontSize: 16,
      fontWeight: '600',
      lineHeight: 22,
      letterSpacing: 0.1,
    },
    number: {
      fontSize: 18,
      fontWeight: '600',
      lineHeight: 24,
      letterSpacing: -0.2,
    },
    numberLarge: {
      fontSize: 32,
      fontWeight: '700',
      lineHeight: 38,
      letterSpacing: -0.5,
    },
  },
} as const;

export type Typography = typeof typography;