/**
 * Trainote Color System
 * Modern, friendly, minimalist premium-level interface
 * Light: soft neutral milky/beige tones with muted teal accent
 * Dark: graphite tones with same teal accent
 */

export const colors = {
  // Light theme
  light: {
    // Background
    background: '#FBF9F5',           // Milky white
    surface: '#FFFFFF',              // Pure white cards
    surfaceElevated: '#F5F3EE',      // Slightly elevated surface
    surfaceHover: '#EDEAE3',         // Hover state

    // Text
    textPrimary: '#1A1A1A',          // Near black
    textSecondary: '#4A4A4A',        // Dark gray
    textTertiary: '#8A8A8A',         // Medium gray
    textInverse: '#FBF9F5',          // White text on dark

    // Accent - muted teal
    accent: '#5A8A8A',               // Primary accent
    accentLight: '#E8F2F2',          // Light accent background
    accentDark: '#457070',           // Darker accent for pressed
    accentMuted: '#A8C8C8',          // Muted accent for borders

    // Semantic
    success: '#6A9C6A',              // Muted green
    successLight: '#E8F2E8',
    warning: '#C4A35A',              // Muted amber
    warningLight: '#F5EFE8',
    error: '#B86A6A',                // Muted red
    errorLight: '#F2E8E8',

    // Borders & Dividers
    border: '#E0DCD3',               // Soft border
    borderStrong: '#D0CBBF',         // Stronger border
    divider: '#EBE8E0',              // Divider lines

    // Shadows
    shadow: 'rgba(26, 26, 26, 0.06)',
    shadowStrong: 'rgba(26, 26, 26, 0.10)',

    // Status bar
    statusBar: 'dark-content',
  },

  // Dark theme
  dark: {
    // Background
    background: '#1A1C1E',           // Graphite black
    surface: '#232629',              // Dark card surface
    surfaceElevated: '#2A2E32',      // Elevated surface
    surfaceHover: '#33383C',         // Hover state

    // Text
    textPrimary: '#F5F3F0',          // Near white
    textSecondary: '#C8C5C0',        // Light gray
    textTertiary: '#8A8884',         // Medium gray
    textInverse: '#1A1C1E',          // Dark text on light

    // Accent - same muted teal
    accent: '#7AB8B8',               // Lighter teal for dark
    accentLight: '#2A3D3D',          // Dark accent background
    accentDark: '#9AD0D0',           // Lighter accent for pressed
    accentMuted: '#5A7A7A',          // Muted accent for borders

    // Semantic
    success: '#8AC08A',
    successLight: '#2D3D2D',
    warning: '#D4B87A',
    warningLight: '#3D382D',
    error: '#D08A8A',
    errorLight: '#3D2D2D',

    // Borders & Dividers
    border: '#3A3D40',
    borderStrong: '#4A4E52',
    divider: '#2E3135',

    // Shadows
    shadow: 'rgba(0, 0, 0, 0.25)',
    shadowStrong: 'rgba(0, 0, 0, 0.40)',

    // Status bar
    statusBar: 'light-content',
  },
} as const;

export type ColorTheme = typeof colors.light;
export type ThemeMode = 'light' | 'dark';