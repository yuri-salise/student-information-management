import {
  createContext,
  useContext,
  useEffect,
  useState,
  type FC,
  type ReactNode,
} from 'react';

export type Theme = 'dark' | 'light';

interface ThemeContextValue {
  theme: Theme;
  isDark: boolean;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export const THEME_STORAGE_KEY = 'sims-theme';

export function resolveInitialTheme(
  storedValue: string | null | undefined,
  defaultTheme: Theme = 'light'
): Theme {
  if (storedValue === 'light' || storedValue === 'dark') {
    return storedValue;
  }
  return defaultTheme;
}

export function applyThemeClass(
  element: { classList: { add: (c: string) => void; remove: (c: string) => void } },
  theme: Theme
): void {
  if (theme === 'light') {
    element.classList.add('light');
    element.classList.remove('dark');
  } else {
    element.classList.remove('light');
    element.classList.add('dark');
  }
}

export interface ThemeProviderProps {
  children: ReactNode;
  defaultTheme?: Theme;
}

export const ThemeProvider: FC<ThemeProviderProps> = ({
  children,
  defaultTheme = 'light',
}) => {
  const [theme, setThemeState] = useState<Theme>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem(THEME_STORAGE_KEY);
      return resolveInitialTheme(stored, defaultTheme);
    }
    return defaultTheme;
  });

  useEffect(() => {
    applyThemeClass(document.documentElement, theme);
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  const toggleTheme = () => {
    setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const setTheme = (newTheme: Theme) => {
    setThemeState(newTheme);
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        isDark: theme === 'dark',
        toggleTheme,
        setTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextValue => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
