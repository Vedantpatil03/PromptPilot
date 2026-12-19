
import {
  createContext,
  useContext,
  useState,
  useLayoutEffect,
  useCallback,
  useMemo,
} from "react";

import {
  THEME_STORAGE_KEY,
  DEFAULT_THEME,
  VALID_THEMES,
} from "../config/appConfig";


// ========================================
// 1. CREATE THEME CONTEXT
// ========================================

const ThemeContext = createContext(undefined);


// ========================================
// 2. GET SAVED THEME
// ========================================

function getInitialTheme() {

  try {

    const savedTheme = localStorage.getItem(
      THEME_STORAGE_KEY
    );

    if (VALID_THEMES.includes(savedTheme)) {
      return savedTheme;
    }

  } catch {
    // Use the default theme if storage is unavailable.
  }

  return DEFAULT_THEME;

}


// ========================================
// 3. THEME PROVIDER
// ========================================

export function ThemeProvider({ children }) {

  const [theme, setThemeState] = useState(
    getInitialTheme
  );


  // Apply theme and save preference.

  useLayoutEffect(() => {

    const root = document.documentElement;

    root.classList.toggle(
      "dark",
      theme === "dark"
    );

    try {

      localStorage.setItem(
        THEME_STORAGE_KEY,
        theme
      );

    } catch {
      // Theme switching still works without storage.
    }

  }, [theme]);


  // Set a specific theme.

  const setTheme = useCallback((newTheme) => {

    if (VALID_THEMES.includes(newTheme)) {
      setThemeState(newTheme);
    }

  }, []);


  // Toggle between light and dark mode.

  const toggleTheme = useCallback(() => {

    setThemeState((previousTheme) =>
      previousTheme === "dark"
        ? "light"
        : "dark"
    );

  }, []);


  // Shared context values.

  const contextValue = useMemo(
    () => ({

      theme,

      isDark: theme === "dark",

      setTheme,

      toggleTheme,

    }),
    [theme, setTheme, toggleTheme]
  );


  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  );

}


// ========================================
// 4. CUSTOM THEME HOOK
// ========================================

export function useTheme() {

  const context = useContext(ThemeContext);

  if (context === undefined) {

    throw new Error(
      "useTheme must be used within a ThemeProvider."
    );

  }

  return context;

}
