import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import type { ThemeMode } from '../types/task';

export type AccentThemeId =
  | 'lavender'
  | 'ocean'
  | 'emerald'
  | 'rose'
  | 'amber'
  | 'teal';

export interface AccentThemePreset {
  id: AccentThemeId;
  name: string;
  swatch: string;
  swatchDark: string;
}

export const ACCENT_THEMES: AccentThemePreset[] = [
  { id: 'lavender', name: 'Tím Lavender', swatch: '#5B4FE0', swatchDark: '#6A5CF5' },
  { id: 'ocean', name: 'Xanh Đại Dương', swatch: '#2563EB', swatchDark: '#3B82F6' },
  { id: 'emerald', name: 'Xanh Ngọc Bích', swatch: '#0F9D6E', swatchDark: '#10B981' },
  { id: 'rose', name: 'Hồng Anh Đào', swatch: '#E11D6D', swatchDark: '#F43F8E' },
  { id: 'amber', name: 'Cam Hoàng Hôn', swatch: '#EA580C', swatchDark: '#F97316' },
  { id: 'teal', name: 'Xanh Cổ Vịt', swatch: '#0D9488', swatchDark: '#14B8A6' },
];

const THEME_STORAGE_KEY = 'nhacne_theme_v1';
const ACCENT_STORAGE_KEY = 'nhacne_accent_theme_v1';

function readInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark' || saved === 'system') {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return 'system';
}

function readInitialAccent(): AccentThemeId {
  try {
    const saved = localStorage.getItem(ACCENT_STORAGE_KEY);
    if (
      saved === 'lavender' ||
      saved === 'ocean' ||
      saved === 'emerald' ||
      saved === 'rose' ||
      saved === 'amber' ||
      saved === 'teal'
    ) {
      return saved;
    }
  } catch {
    // ignore
  }
  return 'lavender';
}

export function useTheme() {
  const [theme, setTheme] = useState<ThemeMode>(readInitialTheme);
  const [accentTheme, setAccentTheme] = useState<AccentThemeId>(readInitialAccent);

  useEffect(() => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
      localStorage.setItem(ACCENT_STORAGE_KEY, accentTheme);
    } catch {
      // ignore storage errors
    }

    const root = document.documentElement;
    root.dataset.accent = accentTheme;
    root.classList.toggle('native-ios', Capacitor.getPlatform() === 'ios');

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      const isDark =
        theme === 'dark' || (theme === 'system' && mediaQuery.matches);
      root.classList.toggle('dark', isDark);
      const bgColor = isDark ? '#121119' : '#F6F5FB';
      root.style.backgroundColor = bgColor;
      root.style.colorScheme = isDark ? 'dark' : 'light';
      document.body.style.backgroundColor = bgColor;

      const metaTheme = document.querySelector('meta[name="theme-color"]');
      if (metaTheme) {
        metaTheme.setAttribute('content', bgColor);
      }
    };

    applyTheme();

    if (theme === 'system') {
      mediaQuery.addEventListener('change', applyTheme);
      return () => mediaQuery.removeEventListener('change', applyTheme);
    }
  }, [theme, accentTheme]);

  return { theme, setTheme, accentTheme, setAccentTheme };
}
