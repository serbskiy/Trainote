/**
 * Trainote Theme System
 * Unified export for colors, typography, spacing
 */

export { colors, type ColorTheme, type ThemeMode } from './colors';
export { typography, type Typography } from './typography';
export { spacing, type Spacing } from './spacing';

// Theme context type
import { ColorTheme, ThemeMode } from './colors';
import { Typography } from './typography';
import { Spacing } from './spacing';

export interface Theme {
  colors: ColorTheme;
  typography: Typography;
  spacing: Spacing;
  mode: ThemeMode;
}

export const createTheme = (mode: ThemeMode): Theme => ({
  colors: mode === 'light' ? colors.light : colors.dark,
  typography,
  spacing,
  mode,
});