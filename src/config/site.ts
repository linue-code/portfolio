export interface NavItem {
  label: string;
  href: `#${string}`;
}

export const SITE_CONFIG = {
  name: 'Linue',
  roleShort: 'Junior DevOps · Python',
  roleFull: 'Начинающий DevOps-инженер',
  heroSummary:
    'Учусь и на практике настраиваю Linux-серверы, контейнеры Docker, обратные прокси Nginx, базовый CI/CD и мониторинг. Пишу небольшие скрипты автоматизации на Bash и базовом Python.',
  email: 'contact@linue.ru',
  telegramUrl: 'https://t.me/quammax',
  githubUrl: 'https://github.com/linue-code',
  cv: {
    available: false,
    paths: {
      ru: '/cv/cv-ru.pdf',
      en: '/cv/cv-en.pdf',
    },
  },
  navItems: [
    { label: 'Статус серверов', href: '#status' },
    { label: 'Кейсы', href: '#projects' },
    { label: 'Стек', href: '#stack' },
    { label: 'Контакты', href: '#contact' },
  ] satisfies readonly NavItem[],
} as const;
