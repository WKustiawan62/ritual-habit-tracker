import { useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ThemePreference } from '../types';
import { settingsRepo } from '../repositories/settingsRepo';

function isThemePreference(value: unknown): value is ThemePreference {
  return value === 'light' || value === 'dark' || value === 'system';
}

export function useTheme() {
  const storedTheme = useLiveQuery(() => settingsRepo.get<unknown>('theme', 'system'), []);
  const theme: ThemePreference = isThemePreference(storedTheme) ? storedTheme : 'system';

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const applyTheme = () => {
      const dark = theme === 'dark' || (theme === 'system' && media.matches);
      document.documentElement.classList.toggle('dark', dark);
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute('content', dark ? '#111412' : '#fbf8fc');
    };
    applyTheme();
    media.addEventListener('change', applyTheme);
    return () => media.removeEventListener('change', applyTheme);
  }, [theme]);

  const setTheme = async (value: ThemePreference) => {
    await settingsRepo.set('theme', value);
  };

  return { theme, setTheme };
}
