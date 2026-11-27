/**
 * Theme Hook
 * Provides access to the current theme (colors, typography, spacing)
 * Supports: light, dark, system modes with AsyncStorage persistence
 */

import React, { createContext, useContext, useState, useMemo, useCallback, useEffect, ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Theme, createTheme, ThemeMode } from '../theme';

const THEME_STORAGE_KEY = 'trainote.theme.mode';

export type ThemeModeExtended = 'light' | 'dark' | 'system';

interface ThemeContextType extends Omit<Theme, 'mode'> {
  themeMode: ThemeModeExtended;
  setThemeMode: (mode: ThemeModeExtended) => void;
  toggleTheme: () => void;
  resolvedMode: ThemeMode;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

// Resolve actual theme (light/dark) based on mode and system preference
const resolveThemeMode = (mode: ThemeModeExtended, systemScheme: 'light' | 'dark' | null): ThemeMode => {
  if (mode === 'system') {
    return systemScheme || 'light';
  }
  return mode;
};

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const [themeMode, setThemeModeState] = useState<ThemeModeExtended>('dark');
  const [isLoaded, setIsLoaded] = useState(false);
  const systemColorScheme = useColorScheme();
  const isMountedRef = React.useRef(true);
  const userChoiceRevision = React.useRef(0);
  const themeWrites = React.useRef<Promise<void>>(Promise.resolve());

  // Load persisted theme on mount
  useEffect(() => {
    isMountedRef.current = true;
    const revision = userChoiceRevision.current;
    const loadTheme = async () => {
      try {
        const stored = await AsyncStorage.getItem(THEME_STORAGE_KEY);
        if (stored && (stored === 'light' || stored === 'dark' || stored === 'system')) {
          if (isMountedRef.current && userChoiceRevision.current === revision) setThemeModeState(stored as ThemeModeExtended);
        }
      } catch (e) {
        console.warn('Failed to load theme from storage:', e);
      } finally {
        if (isMountedRef.current) {
          setIsLoaded(true);
        }
      }
    };
    loadTheme();

    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Resolved mode computed directly - no useEffect setState needed
  const resolvedMode = useMemo(() => {
    if (!isLoaded) return 'dark';
    return resolveThemeMode(themeMode, systemColorScheme);
  }, [themeMode, systemColorScheme, isLoaded]);

  // Persist theme mode when changed
  const setThemeMode = useCallback((mode: ThemeModeExtended) => {
    const revision = ++userChoiceRevision.current;
    // Reflect the choice immediately and keep persisted writes in selection order.
    setThemeModeState(mode);
    themeWrites.current = themeWrites.current.then(async () => {
      try {
        await AsyncStorage.setItem(THEME_STORAGE_KEY, mode);
      } catch (e) {
        console.warn('Failed to save theme to storage:', e);
        // Do not roll back a later choice.
        if (isMountedRef.current && userChoiceRevision.current === revision) {
          try {
            const stored = await AsyncStorage.getItem(THEME_STORAGE_KEY);
            if (isMountedRef.current && userChoiceRevision.current === revision) {
              setThemeModeState(stored === 'light' || stored === 'dark' || stored === 'system' ? stored : 'dark');
            }
          } catch (readError) {
            console.warn('Failed to recover persisted theme:', readError);
          }
        }
      }
    });
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeMode(themeMode === 'light' ? 'dark' : themeMode === 'dark' ? 'system' : 'light');
  }, [themeMode, setThemeMode]);

  const theme = useMemo(() => createTheme(resolvedMode), [resolvedMode]);

  const contextValue: ThemeContextType = useMemo(
    () => ({
      ...theme,
      mode: themeMode, // user's selected mode (light/dark/system)
      themeMode,
      resolvedMode, // actual resolved mode (light/dark)
      setThemeMode,
      toggleTheme,
    }),
    [theme, themeMode, resolvedMode, setThemeMode, toggleTheme]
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