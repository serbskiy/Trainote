/**
 * Trainote Color System
 * Modern minimalist interface with graphite dark theme and muted purple accents
 * Light: clean white surfaces with deep purple accent
 * Dark: graphite backgrounds with muted purple accent
 */

export const colors = {
  // Light theme
  light: {
    // Background
    background: '#FAFAFC',           // Primary background
    surface: '#FFFFFF',              // Card surfaces
    surfaceElevated: '#F0F0F4',      // Elevated surfaces
    surfaceHover: '#E8E8EE',         // Hover/pressed state

    // Text
    textPrimary: '#17171D',          // Primary text
    textSecondary: '#777783',        // Secondary text
    textTertiary: '#A0A0AA',         // Tertiary text
    textInverse: '#FAFAFC',          // Inverse text (on dark surfaces)

    // Accent - muted purple
    accent: '#7054D0',               // Primary accent
    accentLight: '#EDEBFA',          // Light accent background
    accentDark: '#5A42B8',           // Darker accent for pressed
    accentMuted: '#B8AFF5',          // Muted accent for borders

    // Semantic
    success: '#8DBEAC',              // Success green
    successLight: '#E8F5F0',
    warning: '#DDB47B',              // Warning amber
    warningLight: '#F5EDE8',
    error: '#E18B96',                // Error red
    errorLight: '#FDE8EA',

    // Borders & Dividers
    border: '#E0E0E6',               // Soft border
    borderStrong: '#D0D0D8',         // Stronger border
    divider: '#E8E8EE',              // Divider lines

    // Shadows
    shadow: 'rgba(23, 23, 29, 0.08)',
    shadowStrong: 'rgba(23, 23, 29, 0.12)',

    // Status bar
    statusBar: 'dark-content',
  },

  // Dark theme (DEFAULT)
  dark: {
    // Background
    background: '#111114',           // Primary background
    surface: '#24242C',              // Card surfaces
    surfaceElevated: '#1D1D23',      // Elevated surfaces
    surfaceHover: '#2A2A32',         // Hover/pressed state

    // Text
    textPrimary: '#F5F5F7',          // Primary text
    textSecondary: '#94949F',        // Secondary text
    textTertiary: '#6A6A73',         // Tertiary text
    textInverse: '#111114',          // Inverse text (on light surfaces)

    // Accent - muted purple
    accent: '#B6A6FC',               // Primary accent
    accentLight: '#1E1D2A',          // Dark accent background
    accentDark: '#CCC2FF',           // Lighter accent for pressed
    accentMuted: '#7A6FD8',          // Muted accent for borders

    // Semantic
    success: '#8DBEAC',
    successLight: '#1A2A24',
    warning: '#DDB47B',
    warningLight: '#2D2A1E',
    error: '#E18B96',
    errorLight: '#2D1A1E',

    // Borders & Dividers
    border: '#303036',
    borderStrong: '#3A3A42',
    divider: '#24242C',

    // Shadows
    shadow: 'rgba(0, 0, 0, 0.35)',
    shadowStrong: 'rgba(0, 0, 0, 0.50)',

    // Status bar
    statusBar: 'light-content',
  },
} as const;

export type ColorTheme = typeof colors.light;
export type ThemeMode = 'light' | 'dark';