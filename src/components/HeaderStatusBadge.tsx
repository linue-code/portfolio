import { useLocale } from '../i18n/useLocale';
import { useMonitoring } from '../monitoring/useMonitoring';

function formatUptimePct(value: number): string {
  return `${Number(value.toFixed(2))}%`;
}

export function HeaderStatusBadge() {
  const { messages } = useLocale();
  const { state, data } = useMonitoring();

  let dotClass = 'bg-light-outline dark:bg-dark-outline';
  let label = messages.monitoring.badge.loading;
  let metric: string | null = null;

  if (state === 'unconfigured') {
    dotClass = 'bg-light-outline dark:bg-dark-outline';
    label = messages.monitoring.badge.unconfigured;
  } else if (state === 'unavailable') {
    dotClass = 'bg-light-error dark:bg-dark-error';
    label = messages.monitoring.badge.unavailable;
  } else if (state === 'ready' && data) {
    const { health, overallUptime30dPct } = data.summary;
    if (health === 'empty') {
      dotClass = 'bg-light-outline dark:bg-dark-outline';
      label = messages.monitoring.states.emptyTitle;
    } else if (health === 'online') {
      dotClass = 'bg-status-online dark:bg-dark-status-online';
      label = messages.monitoring.badge.online;
      metric =
        overallUptime30dPct !== null
          ? formatUptimePct(overallUptime30dPct)
          : null;
    } else if (health === 'degraded') {
      dotClass = 'bg-status-warning dark:bg-dark-status-warning';
      label = messages.monitoring.badge.degraded;
      metric =
        overallUptime30dPct !== null
          ? formatUptimePct(overallUptime30dPct)
          : null;
    } else {
      dotClass = 'bg-light-error dark:bg-dark-error';
      label = messages.monitoring.badge.down;
      metric =
        overallUptime30dPct !== null
          ? formatUptimePct(overallUptime30dPct)
          : null;
    }
  }

  return (
    <>
      <span
        className={`w-2 h-2 rounded-full shrink-0 ${dotClass}`}
        aria-hidden="true"
      />
      <span className="font-label text-label-sm whitespace-nowrap">
        {label}
        {metric && (
          <span className="hidden sm:inline font-mono text-mono-sm ml-1.5 opacity-90">
            · {metric}
          </span>
        )}
      </span>
    </>
  );
}
