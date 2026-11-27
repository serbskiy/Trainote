/**
 * Trainote Spacing System
 * Consistent spacing scale based on 4px grid
 * Generous whitespace for premium feel
 */

export const spacing = {
  // Base unit: 4px
  0: 0,
  1: 2,
  2: 4,
  3: 6,
  4: 8,
  5: 10,
  6: 12,
  7: 14,
  8: 16,
  9: 18,
  10: 20,
  11: 22,
  12: 24,
  14: 28,
  16: 32,
  18: 36,
  20: 40,
  24: 48,
  28: 56,
  32: 64,
  36: 72,
  40: 80,
  48: 96,
  56: 112,
  64: 128,

  // Semantic spacing aliases
  none: 0,
  xs: 4,      // 4px
  sm: 8,      // 8px
  md: 16,     // 16px
  lg: 24,     // 24px
  xl: 32,     // 32px
  '2xl': 48,  // 48px
  '3xl': 64,  // 64px

  // Component-specific
  cardPadding: 16,
  cardPaddingSm: 16,
  screenPadding: 20,
  screenPaddingSm: 16,
  sectionGap: 24,
  itemGap: 12,
  itemGapSm: 12,
  itemGapXs: 8,
  buttonPaddingVertical: 14,
  buttonPaddingHorizontal: 24,
  inputPaddingVertical: 14,
  inputPaddingHorizontal: 16,
  listItemPaddingVertical: 14,
  listItemPaddingHorizontal: 16,

  // Border radius
  radius: {
    none: 0,
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    '2xl': 24,
    full: 9999,
  },

  // Border width
  borderWidth: {
    none: 0,
    hairline: 0.5,
    thin: 1,
    normal: 2,
    thick: 3,
  },

  // Shadows
  shadow: {
    sm: {
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 2,
      elevation: 1,
    },
    md: {
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.08,
      shadowRadius: 8,
      elevation: 3,
    },
    lg: {
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.10,
      shadowRadius: 16,
      elevation: 5,
    },
    xl: {
      shadowOffset: { width: 0, height: 16 },
      shadowOpacity: 0.12,
      shadowRadius: 24,
      elevation: 8,
    },
  },
} as const;

export type Spacing = typeof spacing;