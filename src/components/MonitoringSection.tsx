import { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Clock,
  Gauge,
  Loader2,
  RefreshCw,
  Server,
  ServerOff,
  WifiOff,
} from 'lucide-react';
import type { Locale } from '../i18n/messages';
import { useLocale } from '../i18n/useLocale';
import { parseKumaTimestamp } from '../monitoring/adapter';
import { formatPercent, getStatusDotClass } from '../monitoring/format';
import type {
  AggregateHealth,
  MonitorHeartbeat,
  MonitorNode,
  MonitorStatus,
  MonitoringSummary,
} from '../monitoring/types';
import { useMonitoring } from '../monitoring/useMonitoring';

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
  bar: string;
} {
  const dot = getStatusDotClass(status);
  switch (status) {
    case 'up':
      return {
        dot,
        pill: 'bg-status-online-container text-on-status-online-container dark:bg-dark-status-online-container dark:text-dark-on-status-online-container',
        bar: 'bg-status-online dark:bg-dark-status-online hover:opacity-85',
      };
    case 'down':
      return {
        dot,
        pill: 'bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container',
        bar: 'bg-light-error dark:bg-dark-error hover:opacity-85',
      };
    case 'pending':
      return {
        dot,
        pill: 'bg-status-warning-container text-on-status-warning-container dark:bg-dark-status-warning-container dark:text-dark-on-status-warning-container',
        bar: 'bg-status-warning dark:bg-dark-status-warning hover:opacity-85',
      };
    case 'maintenance':
      return {
        dot,
        pill: 'bg-light-surface-variant text-light-primary dark:bg-dark-primary-container/60 dark:text-dark-on-primary-container',
        bar: 'bg-light-primary/80 dark:bg-dark-primary/80 hover:opacity-85',
      };
  }
}

function getBannerStyles(health: AggregateHealth): string {
  switch (health) {
    case 'down':
      return 'bg-light-error-container/80 text-light-on-error-container border-light-error/30 dark:bg-dark-error-container/60 dark:text-dark-on-error-container dark:border-dark-error/35';
    case 'degraded':
      return 'bg-status-warning-container/80 text-on-status-warning-container border-status-warning/30 dark:bg-dark-status-warning-container/60 dark:text-dark-on-status-warning-container dark:border-dark-status-warning/35';
    default:
      return 'liquid-glass-inner text-light-on-surface border-glass-specular/70 dark:text-dark-on-surface dark:border-dark-glass-specular/20';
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
      Icon: Gauge,
    },
    {
      label: kpi.activeMonitors,
      value: `${summary.activeMonitors}/${summary.totalMonitors}`,
      Icon: Server,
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
          className="rounded-xl liquid-glass-inner border border-glass-specular/75 dark:border-dark-glass-specular/20 px-gutter-md py-gutter-md flex flex-col gap-gutter-xs"
        >
          <div className="flex items-center justify-between gap-gutter-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span className="font-label text-label-md">{label}</span>
            <Icon className="w-4 h-4 shrink-0 opacity-75" aria-hidden="true" />
          </div>
          <span className="font-mono text-title-lg text-light-on-surface dark:text-dark-on-surface">
            {value}
          </span>
        </div>
      ))}
    </div>
  );
}

interface GroupFilterTabsProps {
  groups: string[];
  activeGroup: string | null;
  onSelect: (group: string | null) => void;
}

function GroupFilterTabs({
  groups,
  activeGroup,
  onSelect,
}: GroupFilterTabsProps) {
  const { messages } = useLocale();
  const { filters } = messages.monitoring;

  const options: Array<{ value: string | null; label: string }> = [
    { value: null, label: filters.all },
    ...groups.map((group) => ({ value: group, label: group })),
  ];

  return (
    <div
      role="group"
      aria-label={filters.groupLabel}
      className="flex flex-wrap items-center gap-gutter-xs"
    >
      {options.map((option) => {
        const isActive = activeGroup === option.value;
        return (
          <button
            key={option.value === null ? '__all__' : `group:${option.value}`}
            type="button"
            aria-pressed={isActive}
            onClick={() => onSelect(option.value)}
            className={`rounded-full px-gutter-md py-1.5 font-label text-label-md transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary cursor-pointer ${
              isActive
                ? 'bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary shadow-sm'
                : 'liquid-glass-inner border border-glass-specular/70 dark:border-dark-glass-specular/20 text-light-on-surface-variant hover:text-light-primary dark:text-dark-on-surface-variant dark:hover:text-dark-primary'
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

interface MonitorCardProps {
  monitor: MonitorNode;
  isSelected: boolean;
  onSelect: () => void;
}

function MonitorCard({ monitor, isSelected, onSelect }: MonitorCardProps) {
  const { messages } = useLocale();
  const { kpi, panel, status, units } = messages.monitoring;
  const styles = getStatusStyles(monitor.status);

  return (
    <button
      type="button"
      aria-pressed={isSelected}
      onClick={onSelect}
      className={`w-full text-left rounded-xl liquid-glass-inner border p-gutter-md flex flex-col gap-gutter-md transition-all duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary cursor-pointer ${
        isSelected
          ? 'border-light-primary/70 ring-2 ring-light-primary/50 dark:border-dark-primary/70 dark:ring-dark-primary/50'
          : 'border-glass-specular/80 dark:border-dark-glass-specular/20 hover:border-light-primary/40 dark:hover:border-dark-primary/40'
      }`}
    >
      <span className="flex w-full items-start justify-between gap-gutter-sm">
        <span className="flex flex-col gap-0.5 min-w-0">
          <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
            {monitor.name}
          </span>
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
            {monitor.group}
          </span>
        </span>
        <span
          className={`inline-flex items-center gap-gutter-xs rounded-full px-gutter-sm py-0.5 font-label text-label-sm shrink-0 ${styles.pill}`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full shrink-0 ${styles.dot}`}
            aria-hidden="true"
          />
          {status[monitor.status]}
        </span>
      </span>

      <span className="grid w-full grid-cols-2 gap-gutter-sm pt-gutter-xs border-t border-glass-specular/60 dark:border-dark-glass-specular/15">
        <span className="flex flex-col gap-0.5">
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {panel.pingLabel}
          </span>
          <span className="font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface">
            {formatPing(monitor.pingMs, units.ms, kpi.noData)}
          </span>
        </span>
        <span className="flex flex-col gap-0.5">
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {panel.uptime30dLabel}
          </span>
          <span className="font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface">
            {formatPercent(monitor.uptime30dPct, kpi.noData)}
          </span>
        </span>
      </span>
    </button>
  );
}

interface HeartbeatChartProps {
  heartbeats: MonitorHeartbeat[];
  uptime30dPct: number | null;
}

function selectHeartbeatsCaptionTemplate(
  count: number,
  locale: Locale,
  templates: { one: string; few: string; many: string },
): string {
  const category = new Intl.PluralRules(locale === 'ru' ? 'ru-RU' : 'en-US').select(count);
  if (category === 'one') {
    return templates.one;
  }
  if (category === 'few') {
    return templates.few;
  }
  return templates.many;
}

function HeartbeatChart({ heartbeats, uptime30dPct }: HeartbeatChartProps) {
  const { locale, messages } = useLocale();
  const { kpi, panel, status, units } = messages.monitoring;

  const caption = selectHeartbeatsCaptionTemplate(
    heartbeats.length,
    locale,
    panel.heartbeatsCaptionTemplates,
  )
    .replace('{count}', String(heartbeats.length))
    .replace('{uptime}', formatPercent(uptime30dPct, kpi.noData));

  return (
    <div className="flex flex-col gap-gutter-xs">
      <div className="flex items-center justify-between gap-gutter-sm">
        <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {panel.heartbeatsTitle}
        </span>
      </div>

      {heartbeats.length === 0 ? (
        <p className="rounded-xl bg-light-surface-container-low/55 dark:bg-dark-surface-container/55 border border-glass-specular/60 dark:border-dark-glass-specular/15 px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {panel.heartbeatsEmpty}
        </p>
      ) : (
        <div className="flex flex-col gap-gutter-xs">
          <ul
            aria-label={panel.heartbeatsTitle}
            className="flex items-end gap-[3px] h-10 w-full rounded-xl bg-light-surface-container-low/55 dark:bg-dark-surface-container/55 border border-glass-specular/60 dark:border-dark-glass-specular/15 px-gutter-sm py-2 overflow-x-auto"
          >
            {heartbeats.map((hb, index) => {
              const styles = getStatusStyles(hb.status);
              const timestamp = formatLastCheck(hb.time, locale, hb.time);
              const pingText =
                hb.pingMs !== null ? ` · ${hb.pingMs} ${units.ms}` : '';
              const label = `${timestamp} — ${status[hb.status]}${pingText}`;

              return (
                <li
                  key={`${hb.time}-${index}`}
                  title={label}
                  aria-label={label}
                  tabIndex={0}
                  className={`flex-1 min-w-[3px] max-w-[16px] shrink-0 h-full rounded-sm transition-opacity duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary ${styles.bar}`}
                >
                  <span className="sr-only">{label}</span>
                </li>
              );
            })}
          </ul>
          <p className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {caption}
          </p>
        </div>
      )}
    </div>
  );
}

interface FeaturedNodePanelProps {
  monitor: MonitorNode;
}

function FeaturedNodePanel({ monitor }: FeaturedNodePanelProps) {
  const { messages } = useLocale();
  const { kpi, panel, status, units } = messages.monitoring;
  const styles = getStatusStyles(monitor.status);
  const note =
    monitor.incidentNote ??
    panel.incidentFallback[monitor.status === 'up' ? 'none' : monitor.status];

  const metrics = [
    {
      label: panel.pingLabel,
      value: formatPing(monitor.pingMs, units.ms, kpi.noData),
    },
    {
      label: panel.uptime24hLabel,
      value: formatPercent(monitor.uptime24hPct, kpi.noData),
    },
    {
      label: panel.uptime30dLabel,
      value: formatPercent(monitor.uptime30dPct, kpi.noData),
    },
  ] as const;

  return (
    <section
      aria-label={monitor.name}
      className="rounded-2xl liquid-glass-inner border border-glass-specular/85 dark:border-dark-glass-specular/25 p-gutter-lg flex flex-col gap-gutter-md"
    >
      <div className="flex flex-wrap items-start justify-between gap-gutter-sm">
        <div className="flex flex-col gap-1 min-w-0">
          <h3 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface break-words">
            {monitor.name}
          </h3>
          <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span>{panel.groupLabel}: </span>
            <span className="text-light-on-surface dark:text-dark-on-surface">
              {monitor.group}
            </span>
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-gutter-xs rounded-full px-gutter-md py-1 font-label text-label-md shrink-0 ${styles.pill}`}
        >
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${styles.dot}`}
            aria-hidden="true"
          />
          {status[monitor.status]}
        </span>
      </div>

      <dl className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm sm:gap-gutter-md pt-gutter-sm border-t border-glass-specular/60 dark:border-dark-glass-specular/15">
        {metrics.map(({ label, value }) => (
          <div
            key={label}
            className="rounded-xl bg-light-surface-container-low/65 dark:bg-dark-surface-container/65 border border-glass-specular/60 dark:border-dark-glass-specular/15 px-gutter-md py-gutter-sm flex flex-col gap-0.5"
          >
            <dt className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {label}
            </dt>
            <dd className="font-mono text-title-lg text-light-on-surface dark:text-dark-on-surface">
              {value}
            </dd>
          </div>
        ))}
      </dl>

      <HeartbeatChart
        heartbeats={monitor.heartbeats}
        uptime30dPct={monitor.uptime30dPct}
      />

      <div className="rounded-xl bg-light-surface-container-low/55 dark:bg-dark-surface-container/55 border border-glass-specular/60 dark:border-dark-glass-specular/15 px-gutter-md py-gutter-sm flex flex-col gap-1">
        <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {panel.incidentTitle}
        </span>
        <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface break-words">
          {note}
        </p>
      </div>
    </section>
  );
}

export function MonitoringSection() {
  const { messages } = useLocale();
  const { state, data, isRefreshing, refresh, retry } = useMonitoring();
  const { badge, states, actions } = messages.monitoring;
  const [activeGroup, setActiveGroup] = useState<string | null>(null);
  const [selectedMonitorId, setSelectedMonitorId] = useState<string | null>(
    null,
  );

  const effectiveGroup =
    activeGroup !== null && data?.groups.includes(activeGroup)
      ? activeGroup
      : null;

  const visibleMonitors = data
    ? effectiveGroup === null
      ? data.monitors
      : data.monitors.filter((monitor) => monitor.group === effectiveGroup)
    : [];

  const selectedMonitor =
    visibleMonitors.find((monitor) => monitor.id === selectedMonitorId) ??
    visibleMonitors[0] ??
    null;

  return (
    <section
      id="status"
      aria-labelledby="monitoring-title"
      className="scroll-mt-24 w-full rounded-2xl liquid-glass border border-glass-specular/85 dark:border-dark-glass-specular/25 px-gutter-lg py-gutter-xl md:px-gutter-xl flex flex-col gap-gutter-lg"
    >
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h2
            id="monitoring-title"
            className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface dark:text-dark-on-surface"
          >
            {messages.monitoring.sectionTitle}
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-3xl">
            {messages.monitoring.sectionSubtitle}
          </p>
        </div>

        {state === 'ready' && (
          <button
            type="button"
            onClick={refresh}
            disabled={isRefreshing}
            aria-busy={isRefreshing}
            className="self-start inline-flex items-center gap-gutter-xs rounded-full liquid-glass-inner border border-glass-specular/80 dark:border-dark-glass-specular/25 px-gutter-md py-2 font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:text-light-primary dark:hover:text-dark-primary hover:border-light-primary/40 dark:hover:border-dark-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary transition-colors duration-state-change ease-state-change shrink-0 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
          >
            <RefreshCw
              className={`w-4 h-4 shrink-0 ${isRefreshing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{isRefreshing ? actions.refreshing : actions.refresh}</span>
          </button>
        )}
      </div>

      {state === 'loading' && (
        <div
          aria-busy="true"
          className="rounded-xl liquid-glass-inner border border-glass-specular/75 dark:border-dark-glass-specular/20 px-gutter-lg py-gutter-xl flex items-center justify-center gap-gutter-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
        >
          <Loader2
            className="w-5 h-5 animate-spin shrink-0"
            aria-hidden="true"
          />
          <span className="font-body text-body-md">{states.loading}</span>
        </div>
      )}

      {state === 'unconfigured' && (
        <div className="rounded-xl liquid-glass-inner border border-glass-specular/75 dark:border-dark-glass-specular/20 px-gutter-lg py-gutter-xl flex flex-col items-center text-center gap-gutter-sm">
          <ServerOff
            className="w-7 h-7 text-light-outline dark:text-dark-outline"
            aria-hidden="true"
          />
          <h3 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
            {states.unconfiguredTitle}
          </h3>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-xl">
            {states.unconfiguredDescription}
          </p>
        </div>
      )}

      {state === 'unavailable' && (
        <div className="rounded-xl liquid-glass-inner border border-light-error/25 dark:border-dark-error/30 px-gutter-lg py-gutter-xl flex flex-col items-center text-center gap-gutter-sm">
          <WifiOff
            className="w-7 h-7 text-light-error dark:text-dark-error"
            aria-hidden="true"
          />
          <h3 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
            {states.unavailableTitle}
          </h3>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-xl">
            {states.unavailableDescription}
          </p>
          <button
            type="button"
            onClick={retry}
            className="mt-gutter-xs inline-flex items-center gap-gutter-sm rounded-full bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-gutter-lg py-2.5 font-label text-label-lg hover:bg-light-primary-container dark:hover:bg-dark-primary-container dark:hover:text-dark-on-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary focus-visible:ring-offset-2 dark:focus-visible:ring-offset-dark-background transition-colors duration-state-change ease-state-change shadow-sm cursor-pointer"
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
            <div className="rounded-xl liquid-glass-inner border border-glass-specular/75 dark:border-dark-glass-specular/20 px-gutter-lg py-gutter-xl flex flex-col items-center text-center gap-gutter-xs">
              <ServerOff
                className="w-6 h-6 text-light-outline dark:text-dark-outline"
                aria-hidden="true"
              />
              <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                {states.emptyTitle}
              </h3>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-lg">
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

              {data.groups.length > 0 && (
                <GroupFilterTabs
                  groups={data.groups}
                  activeGroup={effectiveGroup}
                  onSelect={setActiveGroup}
                />
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
                {visibleMonitors.map((monitor) => (
                  <MonitorCard
                    key={monitor.id}
                    monitor={monitor}
                    isSelected={selectedMonitor?.id === monitor.id}
                    onSelect={() => setSelectedMonitorId(monitor.id)}
                  />
                ))}
              </div>

              {selectedMonitor && (
                <FeaturedNodePanel monitor={selectedMonitor} />
              )}
            </>
          )}
        </>
      )}
    </section>
  );
}
