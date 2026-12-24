import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchKumaMonitoring } from './client';
import { KUMA_HEARTBEATS_ENDPOINT, KUMA_STATUS_ENDPOINT } from './types';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('fetchKumaMonitoring', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('fetches only relative proxy endpoints and returns ready data on valid responses', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async (input) => {
        if (input === KUMA_STATUS_ENDPOINT) {
          return jsonResponse({
            publicGroupList: [
              { name: 'Core', monitorList: [{ id: 1, name: 'edge-01' }] },
            ],
          });
        }
        if (input === KUMA_HEARTBEATS_ENDPOINT) {
          return jsonResponse({
            heartbeatList: {
              '1': [{ status: 1, time: '2026-12-24 10:00:00.000', ping: 19 }],
            },
            uptimeList: { '1_24': 1, '1_720': 0.999 },
          });
        }
        throw new Error(`Unexpected URL: ${String(input)}`);
      });

    const result = await fetchKumaMonitoring();

    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expect(fetchSpy).toHaveBeenCalledWith(
      KUMA_STATUS_ENDPOINT,
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
    expect(fetchSpy).toHaveBeenCalledWith(
      KUMA_HEARTBEATS_ENDPOINT,
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
    expect(result.state).toBe('ready');
    if (result.state === 'ready') {
      expect(result.data.monitors[0].name).toBe('edge-01');
      expect(result.data.summary.overallUptime30dPct).toBe(99.9);
    }
  });

  it.each([
    [503, { status: 'unconfigured' }],
    [501, { error: 'unconfigured' }],
    [404, { code: 'unconfigured' }],
    [503, { unconfigured: true }],
  ])(
    'classifies HTTP %i with %j as unconfigured',
    async (status, body) => {
      vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
        jsonResponse(body, status),
      );

      const result = await fetchKumaMonitoring();
      expect(result).toEqual({ state: 'unconfigured', data: null });
    },
  );

  it('classifies non-unconfigured HTTP errors, network failures, invalid JSON, and malformed payloads as unavailable', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch');

    fetchMock.mockImplementation(async () =>
      jsonResponse({ error: 'upstream_timeout' }, 503),
    );
    expect(await fetchKumaMonitoring()).toEqual({
      state: 'unavailable',
      data: null,
    });

    fetchMock.mockImplementation(async () =>
      jsonResponse({ error: 'not found' }, 404),
    );
    expect(await fetchKumaMonitoring()).toEqual({
      state: 'unavailable',
      data: null,
    });

    fetchMock.mockImplementation(async () => {
      throw new TypeError('Failed to fetch');
    });
    expect(await fetchKumaMonitoring()).toEqual({
      state: 'unavailable',
      data: null,
    });

    fetchMock.mockImplementation(
      async () => new Response('<html>502 Bad Gateway</html>', { status: 200 }),
    );
    expect(await fetchKumaMonitoring()).toEqual({
      state: 'unavailable',
      data: null,
    });

    fetchMock.mockImplementation(async () => jsonResponse({ bad: true }, 200));
    expect(await fetchKumaMonitoring()).toEqual({
      state: 'unavailable',
      data: null,
    });
  });

  it('classifies aborted/timed-out requests as unavailable', async () => {
    vi.useFakeTimers();
    try {
      vi.spyOn(globalThis, 'fetch').mockImplementation(
        (_input, init) =>
          new Promise((_resolve, reject) => {
            init?.signal?.addEventListener('abort', () => {
              reject(new DOMException('Aborted', 'AbortError'));
            });
          }),
      );

      const promise = fetchKumaMonitoring({ timeoutMs: 500 });
      await vi.advanceTimersByTimeAsync(500);
      expect(await promise).toEqual({ state: 'unavailable', data: null });
    } finally {
      vi.useRealTimers();
    }
  });
});
