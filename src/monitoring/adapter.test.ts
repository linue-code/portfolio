import { describe, expect, it } from 'vitest';
import { adaptKumaData, sanitizeText } from './adapter';

describe('adaptKumaData', () => {
  it('normalizes valid multi-group Uptime Kuma payloads and computes KPI aggregates', () => {
    const statusPayload = {
      publicGroupList: [
        {
          name: 'Core',
          monitorList: [
            { id: 1, name: 'eu-edge-01', type: 'http' },
            { id: 2, name: 'eu-api-01', type: 'http' },
          ],
        },
        {
          name: 'Bot',
          monitorList: [{ id: 3, name: 'reels-save-bot', type: 'ping' }],
        },
      ],
      incident: null,
    };

    const heartbeatsPayload = {
      heartbeatList: {
        '1': [
          { status: 1, time: '2026-12-24 10:00:00.000', msg: '200 - OK', ping: 20 },
          { status: 1, time: '2026-12-24 10:01:00.000', msg: '200 - OK', ping: 30 },
        ],
        '2': [
          { status: 1, time: '2026-12-24 10:02:00.000', msg: '200 - OK', ping: 50 },
        ],
        '3': [
          { status: 1, time: '2026-12-24 10:01:30.000', msg: 'OK', ping: 0 },
        ],
      },
      uptimeList: {
        '1_24': 1,
        '1_720': 0.9985,
        '2_24': 0.995,
        '2_720': 0.9915,
        '3_24': 1,
        '3_720': 1,
      },
    };

    const result = adaptKumaData(statusPayload, heartbeatsPayload);

    expect(result.groups).toEqual(['Core', 'Bot']);
    expect(result.incident).toBeNull();
    expect(result.monitors).toHaveLength(3);

    expect(result.monitors[0]).toEqual({
      id: '1',
      name: 'eu-edge-01',
      group: 'Core',
      status: 'up',
      pingMs: 30,
      uptime24hPct: 100,
      uptime30dPct: 99.85,
      heartbeats: [
        { time: '2026-12-24 10:00:00.000', status: 'up', pingMs: 20 },
        { time: '2026-12-24 10:01:00.000', status: 'up', pingMs: 30 },
      ],
      incidentNote: '200 - OK',
    });

    expect(result.monitors[2].pingMs).toBe(0);
    expect(result.summary).toEqual({
      activeMonitors: 3,
      totalMonitors: 3,
      avgPingMs: 27, // round((30 + 50 + 0) / 3)
      overallUptime30dPct: 99.67, // round((99.85 + 99.15 + 100) / 3 * 100) / 100
      lastCheckedAt: '2026-12-24 10:02:00.000',
      health: 'online',
    });
  });

  it('handles down, pending, and maintenance statuses and excludes non-online nodes from avg ping', () => {
    const statusPayload = {
      publicGroupList: [
        {
          name: 'Nodes',
          monitorList: [
            { id: 1, name: 'edge-up' },
            { id: 2, name: 'edge-down' },
            { id: 3, name: 'edge-pending' },
            { id: 4, name: 'edge-maint' },
          ],
        },
      ],
    };

    const heartbeatsPayload = {
      heartbeatList: {
        '1': [{ status: 1, time: '2026-12-24 10:00:00.000', ping: 42 }],
        '2': [{ status: 0, time: '2026-12-24 10:01:00.000', msg: 'Timeout', ping: 999 }],
        '3': [{ status: 2, time: '2026-12-24 10:02:00.000', ping: 120 }],
        '4': [{ status: 3, time: '2026-12-24 10:03:00.000', ping: 80 }],
      },
      uptimeList: {
        '1_720': 1,
        '2_720': 0.9,
      },
    };

    const result = adaptKumaData(statusPayload, heartbeatsPayload);

    expect(result.monitors.map((m) => m.status)).toEqual([
      'up',
      'down',
      'pending',
      'maintenance',
    ]);
    expect(result.summary.activeMonitors).toBe(1);
    expect(result.summary.totalMonitors).toBe(4);
    expect(result.summary.avgPingMs).toBe(42);
    expect(result.summary.overallUptime30dPct).toBe(95);
    expect(result.summary.health).toBe('down');

    const degraded = adaptKumaData(
      {
        publicGroupList: [
          {
            name: 'Nodes',
            monitorList: [
              { id: 1, name: 'edge-up' },
              { id: 3, name: 'edge-pending' },
            ],
          },
        ],
      },
      {
        heartbeatList: {
          '1': [{ status: 1, time: '2026-12-24 10:00:00.000', ping: 40 }],
          '3': [{ status: 2, time: '2026-12-24 10:02:00.000', ping: null }],
        },
        uptimeList: {},
      },
    );

    expect(degraded.summary.health).toBe('degraded');
    expect(degraded.summary.overallUptime30dPct).toBeNull();
  });

  it('strips raw IPv4/IPv6 addresses, internal hostnames, credentials, HTML, and ignores CPU/RAM fields', () => {
    const statusPayload = {
      publicGroupList: [
        {
          name: 'Infra 10.0.0.1',
          monitorList: [
            {
              id: 10,
              name: 'api-node 192.168.1.42 (prod-1.internal)',
              hostname: 'secret-box.local',
              ip: '203.0.113.55',
              cpu: 88,
              ram: 72,
              memory: '16GB',
              username: 'admin',
              password: 'super-secret-password',
            },
            {
              id: 11,
              name: '2001:db8::1',
            },
          ],
        },
      ],
      incident: {
        title: 'Planned check on [2001:db8:85a3::8a2e:370:7334]:8443',
        content:
          '<p>Host node-2.home.arpa restarted; see https://admin:s3cr3t@10.20.30.40/status token=abcd1234 CPU: 91% RAM: 64%</p>',
        style: 'warning',
      },
    };

    const heartbeatsPayload = {
      heartbeatList: {
        '10': [
          {
            status: 1,
            time: '2026-12-24 11:00:00.000',
            msg: 'OK from 192.168.1.42:8080 (db.internal.lan) password=hunter2 CPU: 55% RAM: 40%',
            ping: 24,
            cpu: 55,
            ram: 40,
          },
        ],
        '11': [
          {
            status: 1,
            time: '2026-12-24 11:00:05.000',
            msg: '200 - OK',
            ping: 18,
          },
        ],
      },
      uptimeList: {
        '10_24': 0.99,
        '10_720': 0.985,
      },
    };

    const result = adaptKumaData(statusPayload, heartbeatsPayload);
    const serialized = JSON.stringify(result);

    expect(serialized).not.toMatch(/192\.168\.1\.42/);
    expect(serialized).not.toMatch(/10\.0\.0\.1/);
    expect(serialized).not.toMatch(/203\.0\.113\.55/);
    expect(serialized).not.toMatch(/10\.20\.30\.40/);
    expect(serialized).not.toMatch(/2001:db8/i);
    expect(serialized).not.toMatch(/prod-1\.internal/i);
    expect(serialized).not.toMatch(/secret-box\.local/i);
    expect(serialized).not.toMatch(/home\.arpa/i);
    expect(serialized).not.toMatch(/db\.internal\.lan/i);
    expect(serialized).not.toMatch(/super-secret-password|s3cr3t|hunter2|abcd1234/i);
    expect(serialized).not.toMatch(/"cpu"|"ram"|"memory"|"hostname"|"ip"|"password"/i);
    expect(serialized).not.toMatch(/CPU:|RAM:/i);
    expect(serialized).not.toMatch(/<\/?p>/i);

    expect(result.monitors[0].name).toContain('api-node');
    expect(result.monitors[1].name).toBe('Node #11');
    expect(result.incident).toBeTruthy();
  });

  it('handles empty monitor list and partial/missing fields without fabricating metrics', () => {
    const empty = adaptKumaData(
      { publicGroupList: [] },
      { heartbeatList: {}, uptimeList: {} },
    );

    expect(empty.monitors).toEqual([]);
    expect(empty.groups).toEqual([]);
    expect(empty.incident).toBeNull();
    expect(empty.summary).toEqual({
      activeMonitors: 0,
      totalMonitors: 0,
      avgPingMs: null,
      overallUptime30dPct: null,
      lastCheckedAt: null,
      health: 'empty',
    });

    const partial = adaptKumaData(
      {
        publicGroupList: [
          {
            name: 'Partial',
            monitorList: [{ id: 5, name: 'sparse-node' }],
          },
        ],
      },
      {
        heartbeatList: {
          '5': [
            { status: 1, time: '2026-12-24 12:00:00.000', ping: -5 },
            { status: 1, time: '2026-12-24 12:01:00.000', ping: Number.NaN },
          ],
        },
        uptimeList: {
          '5_24': 1.5,
          '5_720': -0.2,
        },
      },
    );

    expect(partial.monitors[0]).toEqual({
      id: '5',
      name: 'sparse-node',
      group: 'Partial',
      status: 'up',
      pingMs: null,
      uptime24hPct: null,
      uptime30dPct: null,
      heartbeats: [
        { time: '2026-12-24 12:00:00.000', status: 'up', pingMs: null },
        { time: '2026-12-24 12:01:00.000', status: 'up', pingMs: null },
      ],
      incidentNote: null,
    });
    expect(partial.summary.avgPingMs).toBeNull();
    expect(partial.summary.overallUptime30dPct).toBeNull();
  });

  it('handles chronological sorting of heartbeats and preserves latest check timestamp', () => {
    const result = adaptKumaData(
      {
        publicGroupList: [
          {
            name: 'Core',
            monitorList: [{ id: 1, name: 'eu-edge-01' }],
          },
        ],
      },
      {
        heartbeatList: {
          '1': [
            { status: 1, time: '2026-12-24 10:05:00.000', ping: 25 },
            { status: 0, time: '2026-12-24 10:00:00.000', ping: null },
          ],
        },
        uptimeList: {},
      },
    );

    expect(result.monitors[0].status).toBe('up');
    expect(result.monitors[0].pingMs).toBe(25);
    expect(result.monitors[0].heartbeats[0].time).toBe('2026-12-24 10:00:00.000');
    expect(result.monitors[0].heartbeats[1].time).toBe('2026-12-24 10:05:00.000');
    expect(result.summary.lastCheckedAt).toBe('2026-12-24 10:05:00.000');
  });

  it('throws on malformed status or heartbeat payloads', () => {
    expect(() => adaptKumaData(null, { heartbeatList: {} })).toThrow();
    expect(() => adaptKumaData({}, { heartbeatList: {} })).toThrow();
    expect(() =>
      adaptKumaData({ publicGroupList: [] }, null),
    ).toThrow();
    expect(() =>
      adaptKumaData({ publicGroupList: [] }, { unexpected: true }),
    ).toThrow();
  });

  it('redacts multi-token authorization headers without leaking scheme credentials', () => {
    const cleaned = sanitizeText(
      'Failed Authorization: Bearer eyJhbGc.foo.bar and Authorization: Basic dXNlcjpwYXNz on gateway',
    );
    expect(cleaned).not.toMatch(/eyJhbGc|dXNlcjpwYXNz|bearer|basic|authorization/i);
    expect(cleaned).toBe('Failed and on gateway');
  });

  it('redacts cookie headers and session credentials without leaking values', () => {
    const cleaned = sanitizeText(
      'Failed Cookie: session=abc123; csrf=xyz789 and Set-Cookie: sid=s3cr3t; Path=/; HttpOnly on gateway',
    );
    expect(cleaned).not.toMatch(
      /abc123|xyz789|s3cr3t|set-cookie|cookie|httponly|path=/i,
    );
    expect(cleaned).toBe('Failed and on gateway');

    const keysCleaned = sanitizeText(
      'Leak session_id=987654 phpsessid=deadbeef jsessionid=cafebabe connect.sid=s%3Afoo csrf_token=bar123 xsrf_token=baz789 refresh_token=ref456 id_token=idt111 client_secret=cls222 sid=short99 session=tok000 ok',
    );
    expect(keysCleaned).not.toMatch(
      /987654|deadbeef|cafebabe|s%3Afoo|bar123|baz789|ref456|idt111|cls222|short99|tok000|session_id|phpsessid|jsessionid|connect\.sid|csrf_token|xsrf_token|refresh_token|id_token|client_secret|sid=|session=/i,
    );
    expect(keysCleaned).toBe('Leak ok');
  });

  it('preserves C++/Rust-style scoped identifiers while still stripping compressed IPv6 addresses', () => {
    const cleaned = sanitizeText(
      'Error std::bad_alloc in net::addr; dropped fe80::1, 2001:db8::1, ::1, and ::ffff:192.0.2.1',
    );
    expect(cleaned).toContain('std::bad_alloc');
    expect(cleaned).toContain('net::addr');
    expect(cleaned).not.toMatch(/fe80::1|2001:db8::1|::1|192\.0\.2\.1/i);
  });

  it('strips trailing percent signs on CPU/RAM metrics without leaving stray % characters', () => {
    const cleaned = sanitizeText('High CPU 95% on node; RAM: 64% ok');
    expect(cleaned).not.toContain('%');
    expect(cleaned).not.toMatch(/\bCPU\b|\bRAM\b/i);
    expect(cleaned).toBe('High on node; ok');
  });

  it('preserves benign label:email strings while still redacting credentialed userinfo tokens', () => {
    const cleaned = sanitizeText(
      'contact:contact@linue.ru note:admin@example.com failed via user:pass@db.internal:5432',
    );
    expect(cleaned).toContain('contact:contact@linue.ru');
    expect(cleaned).toContain('note:admin@example.com');
    expect(cleaned).not.toMatch(/user:pass|db\.internal/i);
  });

  it('maintains strict weak ordering when parseable and unparseable heartbeat timestamps are interleaved', () => {
    const result = adaptKumaData(
      {
        publicGroupList: [
          {
            name: 'Core',
            monitorList: [{ id: 1, name: 'edge-01' }],
          },
        ],
      },
      {
        heartbeatList: {
          '1': [
            { status: 1, time: '2026-12-24 10:05:00.000', ping: 25 },
            { status: 2, time: 'not-a-timestamp', ping: 50 },
            { status: 0, time: '2026-12-24 10:00:00.000', ping: null },
            { status: 3, time: 'also-invalid', ping: 75 },
          ],
        },
        uptimeList: {},
      },
    );

    expect(result.monitors[0].heartbeats.map((hb) => hb.time)).toEqual([
      'not-a-timestamp',
      'also-invalid',
      '2026-12-24 10:00:00.000',
      '2026-12-24 10:05:00.000',
    ]);
    expect(result.monitors[0].status).toBe('up');
    expect(result.monitors[0].pingMs).toBe(25);
    expect(result.summary.lastCheckedAt).toBe('2026-12-24 10:05:00.000');
  });
});
