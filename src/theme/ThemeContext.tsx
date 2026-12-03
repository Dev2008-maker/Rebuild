import { useEffect } from 'react';
import { ThemeContext } from './useTheme';

const noop = () => {};

/**
 * Light-mode-only application theme provider preserving Rebuild's neutral studio palette.
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', 'light');
    document.documentElement.style.colorScheme = 'light';
  }, []);

  return (
    <ThemeContext.Provider
      value={{
        preference: 'light',
        resolvedTheme: 'light',
        setPreference: noop,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}
