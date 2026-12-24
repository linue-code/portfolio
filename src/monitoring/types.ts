/**
 * Relative browser API endpoints served by the read-only Nginx proxy (ticket #8).
 * The frontend must never call Uptime Kuma directly.
 */
export const KUMA_STATUS_ENDPOINT = '/api/kuma/status';
export const KUMA_HEARTBEATS_ENDPOINT = '/api/kuma/heartbeats';

/**
 * Proxy contract for unconfigured state (HTTP 503, 501, or 404).
 *
 * When Uptime Kuma environment variables are not configured on the Nginx proxy
 * (ticket #8), the proxy responds with status 503, 501, or 404 and a JSON body
 * matching one of:
 *   - `{ "status": "unconfigured" }`
 *   - `{ "error": "unconfigured" }`
 *   - `{ "code": "unconfigured" }`
 *   - `{ "unconfigured": true }`
 *
 * Any other non-2xx status, network failure, timeout, or malformed JSON is
 * classified as `unavailable` (rendered with a Retry action).
 */
export const UNCONFIGURED_HTTP_STATUSES = [404, 501, 503] as const;

export type MonitorStatus = 'up' | 'down' | 'pending' | 'maintenance';

export type AggregateHealth = 'online' | 'degraded' | 'down' | 'empty';

export type MonitoringState =
  | 'loading'
  | 'ready'
  | 'unconfigured'
  | 'unavailable';

export interface MonitorHeartbeat {
  time: string;
  status: MonitorStatus;
  pingMs: number | null;
}

export interface MonitorNode {
  id: string;
  name: string;
  group: string;
  status: MonitorStatus;
  pingMs: number | null;
  uptime24hPct: number | null;
  uptime30dPct: number | null;
  heartbeats: MonitorHeartbeat[];
  incidentNote: string | null;
}

export interface MonitoringSummary {
  activeMonitors: number;
  totalMonitors: number;
  avgPingMs: number | null;
  overallUptime30dPct: number | null;
  lastCheckedAt: string | null;
  health: AggregateHealth;
}

export interface MonitoringData {
  monitors: MonitorNode[];
  groups: string[];
  incident: string | null;
  summary: MonitoringSummary;
}

export type MonitoringResult =
  | { state: 'ready'; data: MonitoringData }
  | { state: 'unconfigured'; data: null }
  | { state: 'unavailable'; data: null };

export interface MonitoringContextValue {
  state: MonitoringState;
  data: MonitoringData | null;
  isRefreshing: boolean;
  refresh: () => void;
  retry: () => void;
}
