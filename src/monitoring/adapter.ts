import type {
  AggregateHealth,
  MonitorHeartbeat,
  MonitorNode,
  MonitorStatus,
  MonitoringData,
  MonitoringSummary,
} from './types';

const DEFAULT_GROUP_NAME = 'General';

const CREDENTIALED_URL_RE =
  /\b[a-zA-Z][a-zA-Z0-9+.-]*:\/\/[^\s/@:]+:[^\s/@]+@[^\s<>"')]+/g;
const BARE_USERINFO_RE =
  /\b(?!(?:contact|note|email|mail|from|to|cc|bcc|author|owner|reply-to|support|info|help):[^\s/@:]+@[a-z0-9.-]+\.[a-z]{2,}(?![:/a-z0-9-])(?!\.\w))[^\s/@:]+:[^\s/@]+@[^\s<>"')]+/gi;
const CREDENTIAL_KV_RE =
  /\b(?:authorization\s*[:=]\s*(?:(?:bearer|basic|digest|token|ntlm|negotiate|apikey)\s+)?[^\s,;)]+|(?:set-)?cookie\s*[:=]\s*[^\s,;)]+(?:;\s*(?:httponly|secure|partitioned|[^\s=;,)]+=[^\s,;)]+))*|(?:password|passwd|pwd|secret|client[_-]?secret|token|auth[_-]?token|refresh[_-]?token|id[_-]?token|api[_-]?key|access[_-]?token|csrf[_-]?token|xsrf[_-]?token|session[_-]?id|sessid|phpsessid|jsessionid|connect\.sid|session|sid)\s*[:=]\s*[^\s,;)]+)/gi;
const IPV6_BRACKETED_RE = /\[[0-9a-fA-F:]*:[0-9a-fA-F:]+\](?::\d{1,5})?/g;
const IPV6_FULL_RE = /\b(?:[0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}\b/g;
const IPV6_COMPRESSED_RE =
  /(?<![0-9a-zA-Z_:])(?:(?:[0-9a-fA-F]{1,4}:){1,6}:(?:[0-9a-fA-F]{1,4}:){0,5}(?:(?:\d{1,3}\.){3}\d{1,3}|[0-9a-fA-F]{1,4})|(?:[0-9a-fA-F]{1,4}:){1,7}:|::(?:[0-9a-fA-F]{1,4}:){0,6}(?:(?:\d{1,3}\.){3}\d{1,3}|[0-9a-fA-F]{1,4}))(?![0-9a-zA-Z_:])/g;
const IPV4_RE = /\b(?:\d{1,3}\.){3}\d{1,3}(?::\d{1,5})?\b/g;
const INTERNAL_HOSTNAME_RE =
  /\b(?:localhost|(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+(?:internal|local|lan|home\.arpa|corp|intranet|priv|localdomain)(?:\.[a-z0-9-]+)*)(?::\d{1,5})?\b/gi;
const CPU_RAM_RE =
  /\b(?:cpu|ram|memory|mem|load\s*avg)\s*[:=]?\s*\d+(?:\.\d+)?(?:\s*(?:gb|mb|kb|gib|mib)\b|\s*%(?![a-zA-Z0-9])|\b)/gi;
const HTML_TAG_RE = /<[^>]*>/g;
const EMPTY_PARENS_RE = /\(\s*\)|\[\s*\]/g;
const MULTISPACE_RE = /\s+/g;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function sanitizeText(raw: unknown): string {
  if (typeof raw !== 'string') {
    return '';
  }

  return raw
    .replace(HTML_TAG_RE, ' ')
    .replace(CREDENTIALED_URL_RE, ' ')
    .replace(BARE_USERINFO_RE, ' ')
    .replace(CREDENTIAL_KV_RE, ' ')
    .replace(IPV6_BRACKETED_RE, ' ')
    .replace(IPV6_FULL_RE, ' ')
    .replace(IPV6_COMPRESSED_RE, ' ')
    .replace(IPV4_RE, ' ')
    .replace(INTERNAL_HOSTNAME_RE, ' ')
    .replace(CPU_RAM_RE, ' ')
    .replace(EMPTY_PARENS_RE, ' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(MULTISPACE_RE, ' ')
    .trim();
}

function mapStatusCode(code: unknown): MonitorStatus | null {
  switch (code) {
    case 0:
      return 'down';
    case 1:
      return 'up';
    case 2:
      return 'pending';
    case 3:
      return 'maintenance';
    default:
      return null;
  }
}

function normalizePing(raw: unknown): number | null {
  if (typeof raw !== 'number' || !Number.isFinite(raw) || raw < 0) {
    return null;
  }
  return Math.round(raw);
}

function normalizeUptimePct(raw: unknown): number | null {
  if (typeof raw !== 'number' || !Number.isFinite(raw) || raw < 0 || raw > 1) {
    return null;
  }
  return Math.round(raw * 10000) / 100;
}

/**
 * Parses Uptime Kuma timestamps (typically UTC `"YYYY-MM-DD HH:mm:ss.SSS"`)
 * into epoch milliseconds without relying on ambiguous local-timezone parsing.
 */
export function parseKumaTimestamp(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }

  const normalized =
    /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(?:\.\d+)?$/.test(trimmed)
      ? `${trimmed.replace(' ', 'T')}Z`
      : trimmed;

  const parsed = Date.parse(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

function normalizeHeartbeats(rawList: unknown): {
  heartbeats: MonitorHeartbeat[];
  latestRawMsg: unknown;
} {
  if (!Array.isArray(rawList)) {
    return { heartbeats: [], latestRawMsg: undefined };
  }

  const parsedEntries: Array<{
    heartbeat: MonitorHeartbeat;
    epochMs: number | null;
    index: number;
    rawMsg: unknown;
  }> = [];

  for (let index = 0; index < rawList.length; index += 1) {
    const item = rawList[index];
    if (!isRecord(item)) {
      continue;
    }

    const status = mapStatusCode(item.status);
    const time = typeof item.time === 'string' ? item.time.trim() : '';
    if (!status || !time) {
      continue;
    }

    parsedEntries.push({
      heartbeat: {
        time,
        status,
        pingMs: normalizePing(item.ping),
      },
      epochMs: parseKumaTimestamp(time),
      index,
      rawMsg: item.msg,
    });
  }

  parsedEntries.sort((a, b) => {
    if (a.epochMs !== null && b.epochMs !== null) {
      if (a.epochMs !== b.epochMs) {
        return a.epochMs - b.epochMs;
      }
      return a.index - b.index;
    }
    if (a.epochMs === null && b.epochMs !== null) {
      return -1;
    }
    if (a.epochMs !== null && b.epochMs === null) {
      return 1;
    }
    return a.index - b.index;
  });

  const latest = parsedEntries[parsedEntries.length - 1];
  return {
    heartbeats: parsedEntries.map((entry) => entry.heartbeat),
    latestRawMsg: latest?.rawMsg,
  };
}

function extractIncident(rawIncident: unknown): string | null {
  if (!isRecord(rawIncident)) {
    return null;
  }

  const title = sanitizeText(rawIncident.title);
  const content = sanitizeText(rawIncident.content);

  if (title && content) {
    return `${title} — ${content}`;
  }
  return title || content || null;
}

function computeAggregateHealth(monitors: MonitorNode[]): AggregateHealth {
  if (monitors.length === 0) {
    return 'empty';
  }
  if (monitors.some((monitor) => monitor.status === 'down')) {
    return 'down';
  }
  if (
    monitors.some(
      (monitor) =>
        monitor.status === 'pending' || monitor.status === 'maintenance',
    )
  ) {
    return 'degraded';
  }
  return 'online';
}

function computeSummary(monitors: MonitorNode[]): MonitoringSummary {
  const totalMonitors = monitors.length;
  const activeMonitors = monitors.filter(
    (monitor) => monitor.status === 'up',
  ).length;

  const onlinePings = monitors
    .filter(
      (monitor): monitor is MonitorNode & { pingMs: number } =>
        monitor.status === 'up' &&
        monitor.pingMs !== null &&
        Number.isFinite(monitor.pingMs) &&
        monitor.pingMs >= 0,
    )
    .map((monitor) => monitor.pingMs);

  const avgPingMs =
    onlinePings.length > 0
      ? Math.round(
          onlinePings.reduce((sum, value) => sum + value, 0) /
            onlinePings.length,
        )
      : null;

  const uptimes30d = monitors
    .map((monitor) => monitor.uptime30dPct)
    .filter((value): value is number => value !== null);

  const overallUptime30dPct =
    uptimes30d.length > 0
      ? Math.round(
          (uptimes30d.reduce((sum, value) => sum + value, 0) /
            uptimes30d.length) *
            100,
        ) / 100
      : null;

  let lastCheckedAt: string | null = null;
  let lastCheckedEpoch = Number.NEGATIVE_INFINITY;

  for (const monitor of monitors) {
    const latestHeartbeat = monitor.heartbeats[monitor.heartbeats.length - 1];
    if (!latestHeartbeat) {
      continue;
    }
    const epochMs = parseKumaTimestamp(latestHeartbeat.time);
    if (epochMs !== null && epochMs > lastCheckedEpoch) {
      lastCheckedEpoch = epochMs;
      lastCheckedAt = latestHeartbeat.time;
    } else if (lastCheckedAt === null) {
      lastCheckedAt = latestHeartbeat.time;
    }
  }

  return {
    activeMonitors,
    totalMonitors,
    avgPingMs,
    overallUptime30dPct,
    lastCheckedAt,
    health: computeAggregateHealth(monitors),
  };
}

/**
 * Pure adapter converting Uptime Kuma status-page and heartbeat API responses
 * into a safe, sanitized view model with no raw IPs, internal hostnames,
 * credentials, or fabricated/CPU/RAM metrics.
 */
export function adaptKumaData(
  statusPayload: unknown,
  heartbeatsPayload: unknown,
): MonitoringData {
  if (!isRecord(statusPayload) || !Array.isArray(statusPayload.publicGroupList)) {
    throw new Error('Invalid Uptime Kuma status payload');
  }

  if (!isRecord(heartbeatsPayload)) {
    throw new Error('Invalid Uptime Kuma heartbeats payload');
  }

  const hasHeartbeatList = isRecord(heartbeatsPayload.heartbeatList);
  const hasUptimeList = isRecord(heartbeatsPayload.uptimeList);
  if (!hasHeartbeatList && !hasUptimeList) {
    throw new Error('Invalid Uptime Kuma heartbeats payload');
  }

  const heartbeatList = hasHeartbeatList
    ? (heartbeatsPayload.heartbeatList as Record<string, unknown>)
    : {};
  const uptimeList = hasUptimeList
    ? (heartbeatsPayload.uptimeList as Record<string, unknown>)
    : {};

  const monitors: MonitorNode[] = [];
  const groups: string[] = [];
  const seenGroups = new Set<string>();
  const seenIds = new Set<string>();

  for (const rawGroup of statusPayload.publicGroupList) {
    if (!isRecord(rawGroup) || !Array.isArray(rawGroup.monitorList)) {
      continue;
    }

    const sanitizedGroup = sanitizeText(rawGroup.name) || DEFAULT_GROUP_NAME;

    for (const rawMonitor of rawGroup.monitorList) {
      if (!isRecord(rawMonitor)) {
        continue;
      }

      const rawId = rawMonitor.id;
      if (typeof rawId !== 'number' && typeof rawId !== 'string') {
        continue;
      }
      const id = String(rawId).trim();
      if (!id || seenIds.has(id)) {
        continue;
      }
      seenIds.add(id);

      if (!seenGroups.has(sanitizedGroup)) {
        seenGroups.add(sanitizedGroup);
        groups.push(sanitizedGroup);
      }

      const name = sanitizeText(rawMonitor.name) || `Node #${id}`;
      const { heartbeats, latestRawMsg } = normalizeHeartbeats(
        heartbeatList[id],
      );
      const latestHeartbeat = heartbeats[heartbeats.length - 1];
      const cleanedMsg = sanitizeText(latestRawMsg);

      monitors.push({
        id,
        name,
        group: sanitizedGroup,
        status: latestHeartbeat?.status ?? 'pending',
        pingMs: latestHeartbeat?.pingMs ?? null,
        uptime24hPct: normalizeUptimePct(uptimeList[`${id}_24`]),
        uptime30dPct: normalizeUptimePct(uptimeList[`${id}_720`]),
        heartbeats,
        incidentNote: cleanedMsg || null,
      });
    }
  }

  return {
    monitors,
    groups,
    incident: extractIncident(statusPayload.incident),
    summary: computeSummary(monitors),
  };
}
