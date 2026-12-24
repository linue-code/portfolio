import { adaptKumaData } from './adapter';
import {
  KUMA_HEARTBEATS_ENDPOINT,
  KUMA_STATUS_ENDPOINT,
  UNCONFIGURED_HTTP_STATUSES,
  type MonitoringResult,
} from './types';

const DEFAULT_TIMEOUT_MS = 10_000;

export interface FetchKumaOptions {
  signal?: AbortSignal;
  timeoutMs?: number;
}

type EndpointResult =
  | { ok: true; payload: unknown }
  | { ok: false; unconfigured: true }
  | { ok: false; unconfigured: false };

function isUnconfiguredBody(body: unknown): boolean {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return false;
  }

  const record = body as Record<string, unknown>;
  return (
    record.status === 'unconfigured' ||
    record.error === 'unconfigured' ||
    record.code === 'unconfigured' ||
    record.unconfigured === true
  );
}

function isUnconfiguredStatus(status: number): boolean {
  return (UNCONFIGURED_HTTP_STATUSES as readonly number[]).includes(status);
}

async function fetchJsonEndpoint(
  url: string,
  signal: AbortSignal,
): Promise<EndpointResult> {
  const response = await fetch(url, {
    signal,
    cache: 'no-store',
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    if (isUnconfiguredStatus(response.status)) {
      try {
        const body: unknown = await response.json();
        if (isUnconfiguredBody(body)) {
          return { ok: false, unconfigured: true };
        }
      } catch {
        // Non-JSON error body is treated as unavailable.
      }
    }
    return { ok: false, unconfigured: false };
  }

  const payload: unknown = await response.json();
  return { ok: true, payload };
}

/**
 * Fetches live monitoring data strictly from the relative Nginx proxy routes
 * (`/api/kuma/status` and `/api/kuma/heartbeats`).
 *
 * See `src/monitoring/types.ts` for the proxy unconfigured contract shared
 * with ticket #8.
 */
export async function fetchKumaMonitoring(
  options: FetchKumaOptions = {},
): Promise<MonitoringResult> {
  const { signal: externalSignal, timeoutMs = DEFAULT_TIMEOUT_MS } = options;

  const controller = new AbortController();
  let timedOut = false;

  const onExternalAbort = () => {
    controller.abort(externalSignal?.reason);
  };

  if (externalSignal) {
    if (externalSignal.aborted) {
      return { state: 'unavailable', data: null };
    }
    externalSignal.addEventListener('abort', onExternalAbort, { once: true });
  }

  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    const [statusResult, heartbeatsResult] = await Promise.all([
      fetchJsonEndpoint(KUMA_STATUS_ENDPOINT, controller.signal),
      fetchJsonEndpoint(KUMA_HEARTBEATS_ENDPOINT, controller.signal),
    ]);

    if (timedOut) {
      return { state: 'unavailable', data: null };
    }

    if (
      (!statusResult.ok && statusResult.unconfigured) ||
      (!heartbeatsResult.ok && heartbeatsResult.unconfigured)
    ) {
      return { state: 'unconfigured', data: null };
    }

    if (!statusResult.ok || !heartbeatsResult.ok) {
      return { state: 'unavailable', data: null };
    }

    const data = adaptKumaData(statusResult.payload, heartbeatsResult.payload);
    return { state: 'ready', data };
  } catch {
    return { state: 'unavailable', data: null };
  } finally {
    clearTimeout(timeoutId);
    externalSignal?.removeEventListener('abort', onExternalAbort);
  }
}
