export const SUPPORTED_THEMES = ['light', 'dark'] as const;

export type Theme = (typeof SUPPORTED_THEMES)[number];

export const THEME_STORAGE_KEY = 'portfolio-theme';

function isTheme(value: string | null | undefined): value is Theme {
  return SUPPORTED_THEMES.includes(value as Theme);
}

export function detectSystemTheme(): Theme {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return 'light';
  }

  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

export function getInitialTheme(): Theme {
  if (typeof window !== 'undefined') {
    try {
      const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (isTheme(stored)) {
        return stored;
      }
    } catch {
      // Ignore storage access errors (e.g., restricted browser contexts)
    }
  }

  return detectSystemTheme();
}

export function persistTheme(theme: Theme): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage write errors
  }
}

export function applyTheme(theme: Theme): void {
  if (typeof document === 'undefined') {
    return;
  }

  document.documentElement.classList.toggle('dark', theme === 'dark');
}
