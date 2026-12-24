import type { MonitorStatus } from './types';

export function formatPercent(value: number | null, fallback = '—'): string {
  if (value === null) {
    return fallback;
  }
  return `${Number(value.toFixed(2))}%`;
}

export const STATUS_DOT_CLASSES: Record<MonitorStatus, string> = {
  up: 'bg-status-online dark:bg-dark-status-online',
  down: 'bg-light-error dark:bg-dark-error',
  pending: 'bg-status-warning dark:bg-dark-status-warning',
  maintenance: 'bg-light-primary dark:bg-dark-primary',
};

export function getStatusDotClass(status: MonitorStatus): string {
  return STATUS_DOT_CLASSES[status];
}
