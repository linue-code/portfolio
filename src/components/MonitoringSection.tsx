import {
  Activity,
  AlertTriangle,
  Clock,
  Loader2,
  RefreshCw,
  Server,
  ServerOff,
  WifiOff,
} from 'lucide-react';
import type { Locale } from '../i18n/messages';
import { useLocale } from '../i18n/useLocale';
import { parseKumaTimestamp } from '../monitoring/adapter';
import type {
  AggregateHealth,
  MonitorNode,
  MonitorStatus,
  MonitoringSummary,
} from '../monitoring/types';
import { useMonitoring } from '../monitoring/useMonitoring';

function formatPercent(value: number | null, fallback: string): string {
  if (value === null) {
    return fallback;
  }
  return `${Number(value.toFixed(2))}%`;
}

function formatPing(
  value: number | null,
  unit: string,
  fallback: string,
): string {
  if (value === null) {
    return fallback;
  }
  return `${value} ${unit}`;
}

function formatLastCheck(
  raw: string | null,
  locale: Locale,
  fallback: string,
): string {
  if (!raw) {
    return fallback;
  }

  const epochMs = parseKumaTimestamp(raw);
  if (epochMs === null) {
    return raw;
  }

  return new Intl.DateTimeFormat(locale === 'ru' ? 'ru-RU' : 'en-GB', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(epochMs));
}

function getStatusStyles(status: MonitorStatus): {
  dot: string;
  pill: string;
} {
  switch (status) {
    case 'up':
      return {
        dot: 'bg-status-online',
        pill: 'bg-status-online-container text-on-status-online-container',
      };
    case 'down':
      return {
        dot: 'bg-light-error',
        pill: 'bg-light-error-container text-light-on-error-container',
      };
    case 'pending':
    case 'maintenance':
      return {
        dot: 'bg-status-warning',
        pill: 'bg-status-warning-container text-on-status-warning-container',
      };
  }
}

function getBannerStyles(health: AggregateHealth): string {
  switch (health) {
    case 'down':
      return 'bg-light-error-container/80 text-light-on-error-container border-light-error/30';
    case 'degraded':
      return 'bg-status-warning-container/80 text-on-status-warning-container border-status-warning/30';
    default:
      return 'liquid-glass-inner text-light-on-surface border-glass-specular/70';
  }
}

interface KpiStripProps {
  summary: MonitoringSummary;
}

function KpiStrip({ summary }: KpiStripProps) {
  const { locale, messages } = useLocale();
  const { kpi, units } = messages.monitoring;

  const items = [
    {
      label: kpi.uptime30d,
      value: formatPercent(summary.overallUptime30dPct, kpi.noData),
      Icon: Activity,
    },
    {
      label: kpi.avgPing,
      value: formatPing(summary.avgPingMs, units.ms, kpi.noData),
      Icon: Server,
    },
    {
      label: kpi.activeMonitors,
      value: `${summary.activeMonitors}/${summary.totalMonitors}`,
      Icon: Activity,
    },
    {
      label: kpi.lastCheck,
      value: formatLastCheck(summary.lastCheckedAt, locale, kpi.noData),
      Icon: Clock,
    },
  ] as const;

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-sm sm:gap-gutter-md">
      {items.map(({ label, value, Icon }) => (
        <div
          key={label}
          className="rounded-xl liquid-glass-inner border border-glass-specular/75 px-gutter-md py-gutter-md flex flex-col gap-gutter-xs"
        >
          <div className="flex items-center justify-between gap-gutter-xs text-light-on-surface-variant">
            <span className="font-label text-label-md">{label}</span>
            <Icon className="w-4 h-4 shrink-0 opacity-75" aria-hidden="true" />
          </div>
          <span className="font-mono text-title-lg text-light-on-surface">
            {value}
          </span>
        </div>
      ))}
    </div>
  );
}

interface MonitorCardProps {
  monitor: MonitorNode;
}

function MonitorCard({ monitor }: MonitorCardProps) {
  const { messages } = useLocale();
  const { kpi, panel, status, units } = messages.monitoring;
  const styles = getStatusStyles(monitor.status);

  return (
    <article className="rounded-xl liquid-glass-inner border border-glass-specular/80 p-gutter-md flex flex-col gap-gutter-md">
      <div className="flex items-start justify-between gap-gutter-sm">
        <div className="flex flex-col gap-0.5 min-w-0">
          <h3 className="font-title text-title-md text-light-on-surface truncate">
            {monitor.name}
          </h3>
          <span className="font-label text-label-sm text-light-on-surface-variant truncate">
            {monitor.group}
          </span>
        </div>
        <span
          className={`inline-flex items-center gap-gutter-xs rounded-full px-gutter-sm py-0.5 font-label text-label-sm shrink-0 ${styles.pill}`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full shrink-0 ${styles.dot}`}
            aria-hidden="true"
          />
          {status[monitor.status]}
        </span>
      </div>

      <dl className="grid grid-cols-2 gap-gutter-sm pt-gutter-xs border-t border-glass-specular/60">
        <div className="flex flex-col gap-0.5">
          <dt className="font-label text-label-sm text-light-on-surface-variant">
            {panel.pingLabel}
          </dt>
          <dd className="font-mono text-mono-md text-light-on-surface">
            {formatPing(monitor.pingMs, units.ms, kpi.noData)}
          </dd>
        </div>
        <div className="flex flex-col gap-0.5">
          <dt className="font-label text-label-sm text-light-on-surface-variant">
            {panel.uptime30dLabel}
          </dt>
          <dd className="font-mono text-mono-md text-light-on-surface">
            {formatPercent(monitor.uptime30dPct, kpi.noData)}
          </dd>
        </div>
      </dl>
    </article>
  );
}

export function MonitoringSection() {
  const { messages } = useLocale();
  const { state, data, retry } = useMonitoring();
  const { badge, states, actions } = messages.monitoring;

  return (
    <section
      id="status"
      aria-labelledby="monitoring-title"
      className="w-full rounded-2xl liquid-glass border border-glass-specular/85 px-gutter-lg py-gutter-xl md:px-gutter-xl flex flex-col gap-gutter-lg"
    >
      <div className="flex flex-col gap-gutter-xs">
        <h2
          id="monitoring-title"
          className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface"
        >
          {messages.monitoring.sectionTitle}
        </h2>
        <p className="font-body text-body-md text-light-on-surface-variant max-w-3xl">
          {messages.monitoring.sectionSubtitle}
        </p>
      </div>

      {state === 'loading' && (
        <div
          aria-busy="true"
          className="rounded-xl liquid-glass-inner border border-glass-specular/75 px-gutter-lg py-gutter-xl flex items-center justify-center gap-gutter-sm text-light-on-surface-variant"
        >
          <Loader2
            className="w-5 h-5 animate-spin shrink-0"
            aria-hidden="true"
          />
          <span className="font-body text-body-md">{states.loading}</span>
        </div>
      )}

      {state === 'unconfigured' && (
        <div className="rounded-xl liquid-glass-inner border border-glass-specular/75 px-gutter-lg py-gutter-xl flex flex-col items-center text-center gap-gutter-sm">
          <ServerOff
            className="w-7 h-7 text-light-outline"
            aria-hidden="true"
          />
          <h3 className="font-title text-title-lg text-light-on-surface">
            {states.unconfiguredTitle}
          </h3>
          <p className="font-body text-body-md text-light-on-surface-variant max-w-xl">
            {states.unconfiguredDescription}
          </p>
        </div>
      )}

      {state === 'unavailable' && (
        <div className="rounded-xl liquid-glass-inner border border-light-error/25 px-gutter-lg py-gutter-xl flex flex-col items-center text-center gap-gutter-sm">
          <WifiOff className="w-7 h-7 text-light-error" aria-hidden="true" />
          <h3 className="font-title text-title-lg text-light-on-surface">
            {states.unavailableTitle}
          </h3>
          <p className="font-body text-body-md text-light-on-surface-variant max-w-xl">
            {states.unavailableDescription}
          </p>
          <button
            type="button"
            onClick={retry}
            className="mt-gutter-xs inline-flex items-center gap-gutter-sm rounded-full bg-light-primary text-light-on-primary px-gutter-lg py-2.5 font-label text-label-lg hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-colors duration-state-change ease-state-change shadow-sm cursor-pointer"
          >
            <RefreshCw className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{actions.retry}</span>
          </button>
        </div>
      )}

      {state === 'ready' && data && (
        <>
          <KpiStrip summary={data.summary} />

          {data.summary.health === 'empty' ? (
            <div className="rounded-xl liquid-glass-inner border border-glass-specular/75 px-gutter-lg py-gutter-xl flex flex-col items-center text-center gap-gutter-xs">
              <ServerOff
                className="w-6 h-6 text-light-outline"
                aria-hidden="true"
              />
              <h3 className="font-title text-title-md text-light-on-surface">
                {states.emptyTitle}
              </h3>
              <p className="font-body text-body-md text-light-on-surface-variant max-w-lg">
                {states.emptyDescription}
              </p>
            </div>
          ) : (
            <>
              {(data.summary.health === 'degraded' ||
                data.summary.health === 'down' ||
                data.incident) && (
                <div
                  role={data.summary.health === 'down' ? 'alert' : 'note'}
                  className={`rounded-xl border px-gutter-md py-gutter-sm flex items-start gap-gutter-sm ${getBannerStyles(data.summary.health)}`}
                >
                  <AlertTriangle
                    className="w-5 h-5 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="flex flex-col gap-0.5">
                    {(data.summary.health === 'degraded' ||
                      data.summary.health === 'down') && (
                      <span className="font-label text-label-lg">
                        {data.summary.health === 'down'
                          ? badge.down
                          : badge.degraded}
                      </span>
                    )}
                    {data.incident && (
                      <p className="font-body text-body-md">{data.incident}</p>
                    )}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
                {data.monitors.map((monitor) => (
                  <MonitorCard key={monitor.id} monitor={monitor} />
                ))}
              </div>
            </>
          )}
        </>
      )}
    </section>
  );
}
