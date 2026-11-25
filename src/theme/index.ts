/**
 * Trainote Theme System
 * Unified export for colors, typography, spacing
 */

import { colors, type ColorTheme, type ThemeMode } from './colors';
import { typography, type Typography } from './typography';
import { spacing, type Spacing } from './spacing';

export { colors, type ColorTheme, type ThemeMode } from './colors';
export { typography, type Typography } from './typography';
export { spacing, type Spacing } from './spacing';

// Extended theme mode with system option
export type ThemeModeExtended = 'light' | 'dark' | 'system';

export interface Theme {
  colors: ColorTheme;
  typography: Typography;
  spacing: Spacing;
  mode: ThemeMode; // resolved actual mode (light/dark)
}

export const createTheme = (mode: ThemeMode): Theme => ({
  colors: (mode === 'light' ? colors.light : colors.dark) as ColorTheme,
  typography,
  spacing,
  mode,
});