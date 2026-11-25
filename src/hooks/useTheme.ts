/**
 * Theme Hook
 * Provides access to the current theme (colors, typography, spacing)
 */

import React, { createContext, useContext, useState, useMemo, useCallback, ReactNode } from 'react';
import { Theme, createTheme, ThemeMode } from '../theme';

interface ThemeContextType extends Theme {
  toggleTheme: () => void;
  setTheme: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const [themeMode, setThemeMode] = useState<ThemeMode>('light');

  const toggleTheme = useCallback(() => {
    setThemeMode((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const setTheme = useCallback((mode: ThemeMode) => {
    setThemeMode(mode);
  }, []);

  const theme = useMemo(() => createTheme(themeMode), [themeMode]);

  const contextValue: ThemeContextType = useMemo(
    () => ({
      ...theme,
      toggleTheme,
      setTheme,
    }),
    [theme, toggleTheme, setTheme]
  );

  return React.createElement(
    ThemeContext.Provider,
    { value: contextValue },
    children
  );
};

export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};