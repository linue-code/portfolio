import type { Locale, Messages } from '../i18n/messages';

export type ProjectCopyKey = Exclude<
  keyof Messages['projects'],
  'sectionTitle' | 'sectionSubtitle'
>;

export interface ProjectCopy {
  eyebrow: string;
  title: string;
  summary: string;
  highlights: readonly string[];
  ctaLabel: string;
}

export type ProjectEntry = {
  id: string;
  repoUrl: string;
  stack: readonly string[];
} & (
  | { copyKey: ProjectCopyKey; copy?: never }
  | { copy: Record<Locale, ProjectCopy>; copyKey?: never }
);

export const PROJECTS: readonly ProjectEntry[] = [
  {
    id: 'reels-save',
    copyKey: 'reelsSave',
    repoUrl: 'https://github.com/linue-code/reels-bot',
    stack: [
      'Docker Compose',
      'Ansible',
      'Nginx + TLS',
      'Prometheus',
      'Grafana',
      'Alertmanager',
      'PostgreSQL',
      'GitHub Actions',
    ],
  },
];
