export const TECH_STACK = [
  'Linux',
  'Docker',
  'Docker Compose',
  'Nginx',
  'GitHub Actions',
  'Ansible',
  'Prometheus',
  'Grafana',
  'PostgreSQL',
  'Bash',
  'Python',
  'Git',
] as const;

export type TechStackItem = (typeof TECH_STACK)[number];
