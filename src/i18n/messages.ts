import type { NavKey } from '../config/site';

export const SUPPORTED_LOCALES = ['ru', 'en'] as const;

export type Locale = (typeof SUPPORTED_LOCALES)[number];

export interface Messages {
  meta: {
    title: string;
    description: string;
  };
  header: {
    navLabel: string;
    roleShort: string;
    nav: Record<NavKey, string>;
    statusPrefix: string;
    statusWaiting: string;
    languageSwitcherLabel: string;
    languageOptions: {
      ru: string;
      en: string;
    };
    themeToggle: {
      toDark: string;
      toLight: string;
    };
  };
  hero: {
    roleFull: string;
    summary: string;
    telegramLabel: string;
    githubLabel: string;
    cvLabel: string;
    cvSoon: string;
  };
  monitoring: {
    sectionTitle: string;
    sectionSubtitle: string;
    badge: {
      online: string;
      degraded: string;
      down: string;
      unconfigured: string;
      unavailable: string;
      loading: string;
    };
    kpi: {
      uptime30d: string;
      avgPing: string;
      activeMonitors: string;
      lastCheck: string;
      noData: string;
    };
    filters: {
      groupLabel: string;
      all: string;
    };
    status: {
      up: string;
      down: string;
      pending: string;
      maintenance: string;
    };
    panel: {
      selectHint: string;
      groupLabel: string;
      pingLabel: string;
      uptime24hLabel: string;
      uptime30dLabel: string;
      heartbeatsTitle: string;
      heartbeatsCaptionTemplates: {
        one: string;
        few: string;
        many: string;
      };
      heartbeatsEmpty: string;
      incidentTitle: string;
      incidentFallback: {
        none: string;
        down: string;
        pending: string;
        maintenance: string;
      };
    };
    actions: {
      refresh: string;
      refreshing: string;
      retry: string;
    };
    states: {
      loading: string;
      unconfiguredTitle: string;
      unconfiguredDescription: string;
      unavailableTitle: string;
      unavailableDescription: string;
      emptyTitle: string;
      emptyDescription: string;
    };
    units: {
      ms: string;
    };
  };
  projects: {
    sectionTitle: string;
    sectionSubtitle: string;
    reelsSave: {
      eyebrow: string;
      title: string;
      summary: string;
      highlights: readonly string[];
      ctaLabel: string;
    };
  };
  stack: {
    sectionTitle: string;
    sectionSubtitle: string;
  };
  contact: {
    sectionTitle: string;
    sectionSubtitle: string;
    emailTitle: string;
    emailDescription: string;
    telegramTitle: string;
    telegramDescription: string;
    githubTitle: string;
    githubDescription: string;
    cvTitle: string;
    cvDescription: string;
    cvSoon: string;
  };
  footer: {
    note: string;
    sourceLabel: string;
  };
}

export const MESSAGES: Record<Locale, Messages> = {
  ru: {
    meta: {
      title: 'Linue — Начинающий DevOps-инженер',
      description:
        'Linue — начинающий DevOps-инженер с базовым знанием Python. Linux, Docker, Nginx, CI/CD и реальный мониторинг серверов.',
    },
    header: {
      navLabel: 'Основная навигация',
      roleShort: 'Junior DevOps · Python',
      nav: {
        status: 'Статус серверов',
        projects: 'Кейсы',
        stack: 'Стек',
        contact: 'Контакты',
      },
      statusPrefix: 'Статус: ',
      statusWaiting: 'ожидание',
      languageSwitcherLabel: 'Выбор языка',
      languageOptions: {
        ru: 'RU',
        en: 'EN',
      },
      themeToggle: {
        toDark: 'Включить тёмную тему',
        toLight: 'Включить светлую тему',
      },
    },
    hero: {
      roleFull: 'Начинающий DevOps-инженер',
      summary:
        'Учусь и на практике настраиваю Linux-серверы, контейнеры Docker, обратные прокси Nginx, базовый CI/CD и мониторинг. Пишу небольшие скрипты автоматизации на Bash и базовом Python.',
      telegramLabel: 'Telegram',
      githubLabel: 'GitHub',
      cvLabel: 'CV',
      cvSoon: 'Скоро',
    },
    monitoring: {
      sectionTitle: 'Статус серверов',
      sectionSubtitle:
        'Реальная телеметрия доступности из Uptime Kuma через read-only прокси — только алиасы узлов, без IP-адресов и выдуманных метрик.',
      badge: {
        online: 'Все узлы в сети',
        degraded: 'Есть предупреждения',
        down: 'Обнаружен сбой',
        unconfigured: 'Мониторинг не настроен',
        unavailable: 'Статус недоступен',
        loading: 'Проверка статуса',
      },
      kpi: {
        uptime30d: 'Аптайм 30 дн.',
        avgPing: 'Средний пинг',
        activeMonitors: 'Активные узлы',
        lastCheck: 'Последняя проверка',
        noData: '—',
      },
      filters: {
        groupLabel: 'Фильтр групп мониторинга',
        all: 'Все',
      },
      status: {
        up: 'В сети',
        down: 'Недоступен',
        pending: 'Ожидание',
        maintenance: 'Обслуживание',
      },
      panel: {
        selectHint: 'Выберите узел, чтобы посмотреть подробную телеметрию.',
        groupLabel: 'Группа',
        pingLabel: 'Задержка',
        uptime24hLabel: 'Аптайм 24 ч',
        uptime30dLabel: 'Аптайм 30 дн.',
        heartbeatsTitle: 'История проверок',
        heartbeatsCaptionTemplates: {
          one: 'Последняя {count} проверка от Uptime Kuma · аптайм 30 дн.: {uptime}',
          few: 'Последние {count} проверки от Uptime Kuma · аптайм 30 дн.: {uptime}',
          many: 'Последние {count} проверок от Uptime Kuma · аптайм 30 дн.: {uptime}',
        },
        heartbeatsEmpty: 'Нет данных о последних проверках.',
        incidentTitle: 'Заметка о состоянии',
        incidentFallback: {
          none: 'Активных инцидентов не зафиксировано.',
          down: 'Узел не отвечает на проверки. Проверьте состояние сервиса позже.',
          pending: 'Ожидается подтверждение статуса после последней проверки.',
          maintenance: 'Узел находится в плановом обслуживании.',
        },
      },
      actions: {
        refresh: 'Обновить',
        refreshing: 'Обновление…',
        retry: 'Повторить',
      },
      states: {
        loading: 'Загрузка данных мониторинга…',
        unconfiguredTitle: 'Uptime Kuma не подключён',
        unconfiguredDescription:
          'Переменные окружения прокси мониторинга ещё не заданы. Как только источник будет настроен, здесь появится реальный аптайм узлов.',
        unavailableTitle: 'Данные мониторинга временно недоступны',
        unavailableDescription:
          'Не удалось получить ответ от прокси Uptime Kuma. Метрики не подменяются — попробуйте обновить статус чуть позже.',
        emptyTitle: 'Нет доступных мониторов',
        emptyDescription:
          'Статус-страница Uptime Kuma вернула пустой список узлов.',
      },
      units: {
        ms: 'мс',
      },
    },
    projects: {
      sectionTitle: 'Практические кейсы',
      sectionSubtitle:
        'Реальная инфраструктура с открытым исходным кодом, которую можно изучить в репозитории.',
      reelsSave: {
        eyebrow: 'Инфраструктурный кейс',
        title: 'Reels Save',
        summary:
          'Self-hosted Telegram-бот с воспроизводимым развёртыванием, мониторингом, резервным копированием базы данных и автоматическими проверками CI/CD.',
        highlights: [
          'Контейнеризация и оркестрация сервисов через Docker Compose',
          'Автоматизация настройки сервера с помощью Ansible (IaC)',
          'Обратный прокси Nginx и терминация TLS',
          'Мониторинг и алерты на базе Prometheus, Grafana и Alertmanager',
          'Скрипты резервного копирования и восстановления PostgreSQL',
          'Пайплайн CI/CD в GitHub Actions',
        ],
        ctaLabel: 'Открыть на GitHub',
      },
    },
    stack: {
      sectionTitle: 'Стек и инструменты',
      sectionSubtitle:
        'Инструменты, с которыми работаю на практике в собственных проектах и пет-инфраструктуре.',
    },
    contact: {
      sectionTitle: 'Контакты',
      sectionSubtitle:
        'Открыт к стажировкам и junior DevOps позициям. Быстрее всего отвечаю в Telegram.',
      emailTitle: 'Email',
      emailDescription: 'Для писем, тестовых заданий и приглашений на интервью.',
      telegramTitle: 'Telegram',
      telegramDescription: 'Самый быстрый способ обсудить вакансию или проект.',
      githubTitle: 'GitHub',
      githubDescription: 'Репозитории с инфраструктурой, конфигами и скриптами.',
      cvTitle: 'Резюме (CV)',
      cvDescription: 'PDF-версия скоро будет добавлена.',
      cvSoon: 'Скоро',
    },
    footer: {
      note: 'Linue · Построено без фейковых метрик и внешних CDN.',
      sourceLabel: 'Исходный код',
    },
  },
  en: {
    meta: {
      title: 'Linue — Junior DevOps Engineer',
      description:
        'Linue — junior DevOps engineer with basic Python. Linux, Docker, Nginx, CI/CD, and live server monitoring.',
    },
    header: {
      navLabel: 'Primary navigation',
      roleShort: 'Junior DevOps · Python',
      nav: {
        status: 'Server Status',
        projects: 'Projects',
        stack: 'Stack',
        contact: 'Contact',
      },
      statusPrefix: 'Status: ',
      statusWaiting: 'waiting',
      languageSwitcherLabel: 'Language selector',
      languageOptions: {
        ru: 'RU',
        en: 'EN',
      },
      themeToggle: {
        toDark: 'Switch to dark theme',
        toLight: 'Switch to light theme',
      },
    },
    hero: {
      roleFull: 'Junior DevOps Engineer',
      summary:
        'Learning and hands-on configuring Linux servers, Docker containers, Nginx reverse proxies, basic CI/CD, and monitoring. I write small automation scripts in Bash and basic Python.',
      telegramLabel: 'Telegram',
      githubLabel: 'GitHub',
      cvLabel: 'CV',
      cvSoon: 'Soon',
    },
    monitoring: {
      sectionTitle: 'Server Status',
      sectionSubtitle:
        'Live availability telemetry from Uptime Kuma through a read-only proxy — node aliases only, no raw IPs or fabricated metrics.',
      badge: {
        online: 'All nodes online',
        degraded: 'Warnings detected',
        down: 'Outage detected',
        unconfigured: 'Monitoring unconfigured',
        unavailable: 'Status unavailable',
        loading: 'Checking status',
      },
      kpi: {
        uptime30d: '30d Uptime',
        avgPing: 'Average Ping',
        activeMonitors: 'Active Nodes',
        lastCheck: 'Last Check',
        noData: '—',
      },
      filters: {
        groupLabel: 'Filter monitor groups',
        all: 'All',
      },
      status: {
        up: 'Online',
        down: 'Down',
        pending: 'Pending',
        maintenance: 'Maintenance',
      },
      panel: {
        selectHint: 'Select a node to inspect its telemetry details.',
        groupLabel: 'Group',
        pingLabel: 'Latency',
        uptime24hLabel: '24h Uptime',
        uptime30dLabel: '30d Uptime',
        heartbeatsTitle: 'Recent Checks',
        heartbeatsCaptionTemplates: {
          one: 'Last {count} check from Uptime Kuma · 30d uptime: {uptime}',
          few: 'Last {count} checks from Uptime Kuma · 30d uptime: {uptime}',
          many: 'Last {count} checks from Uptime Kuma · 30d uptime: {uptime}',
        },
        heartbeatsEmpty: 'No recent heartbeat data available.',
        incidentTitle: 'Status Note',
        incidentFallback: {
          none: 'No active incidents reported.',
          down: 'Node is not responding to checks. Please verify again shortly.',
          pending: 'Waiting for status confirmation from the latest check.',
          maintenance: 'Node is currently under scheduled maintenance.',
        },
      },
      actions: {
        refresh: 'Refresh',
        refreshing: 'Refreshing…',
        retry: 'Retry',
      },
      states: {
        loading: 'Loading monitoring data…',
        unconfiguredTitle: 'Uptime Kuma is not connected',
        unconfiguredDescription:
          'The monitoring proxy environment variables are not configured yet. Real node uptime will appear here once connected.',
        unavailableTitle: 'Monitoring data is temporarily unavailable',
        unavailableDescription:
          'Could not reach the Uptime Kuma proxy. No metrics are fabricated — please try refreshing again shortly.',
        emptyTitle: 'No monitors available',
        emptyDescription:
          'The Uptime Kuma status page returned an empty monitor list.',
      },
      units: {
        ms: 'ms',
      },
    },
    projects: {
      sectionTitle: 'Featured Projects',
      sectionSubtitle:
        'Real open-source infrastructure you can inspect directly in the repository.',
      reelsSave: {
        eyebrow: 'Infrastructure Case Study',
        title: 'Reels Save',
        summary:
          'Self-hosted Telegram bot with reproducible deployment, monitoring, PostgreSQL backups, and automated CI/CD checks.',
        highlights: [
          'Service containerization and orchestration with Docker Compose',
          'Server provisioning automation with Ansible (IaC)',
          'Nginx reverse proxy and TLS termination',
          'Monitoring and alerting with Prometheus, Grafana, and Alertmanager',
          'PostgreSQL backup and restore scripts',
          'CI/CD workflow in GitHub Actions',
        ],
        ctaLabel: 'View on GitHub',
      },
    },
    stack: {
      sectionTitle: 'Tech Stack',
      sectionSubtitle:
        'Core tools I work with hands-on across personal projects and infrastructure labs.',
    },
    contact: {
      sectionTitle: 'Contact',
      sectionSubtitle:
        'Open to internships and junior DevOps roles. Telegram is the fastest way to reach me.',
      emailTitle: 'Email',
      emailDescription: 'For messages, take-home tasks, and interview invites.',
      telegramTitle: 'Telegram',
      telegramDescription: 'Fastest way to chat about a role or project.',
      githubTitle: 'GitHub',
      githubDescription: 'Repositories with infrastructure, configs, and scripts.',
      cvTitle: 'Resume (CV)',
      cvDescription: 'PDF version will be added soon.',
      cvSoon: 'Soon',
    },
    footer: {
      note: 'Linue · Built without fake metrics or external CDNs.',
      sourceLabel: 'Source code',
    },
  },
};
