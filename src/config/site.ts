import type { Locale } from '../i18n/messages';

export type NavKey = 'status' | 'projects' | 'stack' | 'contact';

export interface NavItemConfig {
  key: NavKey;
  href: `#${string}`;
}

export interface CvConfig {
  available: boolean;
  files: Record<Locale, string>;
}

export const SITE_CONFIG = {
  name: 'Linue',
  email: 'contact@linue.ru',
  telegramUrl: 'https://t.me/quammax',
  githubUrl: 'https://github.com/linue-code',
  sourceUrl: 'https://github.com/linue-code/portfolio',
  cv: {
    available: false,
    files: {
      ru: '/cv/cv-ru.pdf',
      en: '/cv/cv-en.pdf',
    },
  } satisfies CvConfig,
  navItems: [
    { key: 'status', href: '#status' },
    { key: 'projects', href: '#projects' },
    { key: 'stack', href: '#stack' },
    { key: 'contact', href: '#contact' },
  ] satisfies readonly NavItemConfig[],
} as const;
