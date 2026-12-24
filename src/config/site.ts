export type NavKey = 'status' | 'projects' | 'stack' | 'contact';

export interface NavItemConfig {
  key: NavKey;
  href: `#${string}`;
}

export const SITE_CONFIG = {
  name: 'Linue',
  email: 'contact@linue.ru',
  telegramUrl: 'https://t.me/quammax',
  githubUrl: 'https://github.com/linue-code',
  navItems: [
    { key: 'status', href: '#status' },
    { key: 'projects', href: '#projects' },
    { key: 'stack', href: '#stack' },
    { key: 'contact', href: '#contact' },
  ] satisfies readonly NavItemConfig[],
} as const;
