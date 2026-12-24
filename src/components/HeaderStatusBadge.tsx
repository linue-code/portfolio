import { useLocale } from '../i18n/useLocale';
import { formatPercent, getStatusDotClass } from '../monitoring/format';
import { useMonitoring } from '../monitoring/useMonitoring';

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
    dotClass = getStatusDotClass('down');
    label = messages.monitoring.badge.unavailable;
  } else if (state === 'ready' && data) {
    const { health, overallUptime30dPct } = data.summary;
    if (health === 'empty') {
      dotClass = 'bg-light-outline dark:bg-dark-outline';
      label = messages.monitoring.states.emptyTitle;
    } else {
      metric =
        overallUptime30dPct !== null
          ? formatPercent(overallUptime30dPct)
          : null;
      if (health === 'online') {
        dotClass = getStatusDotClass('up');
        label = messages.monitoring.badge.online;
      } else if (health === 'degraded') {
        dotClass = getStatusDotClass('pending');
        label = messages.monitoring.badge.degraded;
      } else {
        dotClass = getStatusDotClass('down');
        label = messages.monitoring.badge.down;
      }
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
