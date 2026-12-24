import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getInitialLocale, persistLocale } from './locale';
import { MESSAGES, type Locale, type Messages } from './messages';
import { LocaleContext, type LocaleContextValue } from './useLocale';

function syncDocumentMetadata(locale: Locale, messages: Messages): void {
  document.documentElement.lang = locale;
  document.title = messages.meta.title;

  let descriptionMeta = document.head.querySelector<HTMLMetaElement>(
    'meta[name="description"]',
  );
  if (!descriptionMeta) {
    descriptionMeta = document.createElement('meta');
    descriptionMeta.name = 'description';
    document.head.appendChild(descriptionMeta);
  }
  descriptionMeta.content = messages.meta.description;
}

export interface LocaleProviderProps {
  children: ReactNode;
}

export function LocaleProvider({ children }: LocaleProviderProps) {
  const [locale, setLocaleState] = useState<Locale>(() => getInitialLocale());
  const messages = MESSAGES[locale];

  const setLocale = useCallback((nextLocale: Locale) => {
    setLocaleState(nextLocale);
    persistLocale(nextLocale);
  }, []);

  useEffect(() => {
    syncDocumentMetadata(locale, messages);
  }, [locale, messages]);

  const value = useMemo<LocaleContextValue>(
    () => ({ locale, setLocale, messages }),
    [locale, setLocale, messages],
  );

  return (
    <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
  );
}
