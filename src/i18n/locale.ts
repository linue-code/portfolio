import { SUPPORTED_LOCALES, type Locale } from './messages';

export const LOCALE_STORAGE_KEY = 'portfolio-locale';

function isLocale(value: string | null | undefined): value is Locale {
  return SUPPORTED_LOCALES.includes(value as Locale);
}

export function detectBrowserLocale(): Locale {
  if (typeof navigator === 'undefined') {
    return 'en';
  }

  const preferred = navigator.language || navigator.languages?.[0] || '';
  return preferred.toLowerCase().startsWith('ru') ? 'ru' : 'en';
}

export function getInitialLocale(): Locale {
  if (typeof window !== 'undefined') {
    try {
      const stored = window.localStorage.getItem(LOCALE_STORAGE_KEY);
      if (isLocale(stored)) {
        return stored;
      }
    } catch {
      // Ignore storage access errors (e.g., restricted browser contexts)
    }
  }

  return detectBrowserLocale();
}

export function persistLocale(locale: Locale): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // Ignore storage write errors
  }
}
