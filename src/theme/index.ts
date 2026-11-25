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

export interface Theme {
  colors: ColorTheme;
  typography: Typography;
  spacing: Spacing;
  mode: ThemeMode;
}

export const createTheme = (mode: ThemeMode): Theme => ({
  colors: (mode === 'light' ? colors.light : colors.dark) as ColorTheme,
  typography,
  spacing,
  mode,
});