import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { KUMA_HEARTBEATS_ENDPOINT, KUMA_STATUS_ENDPOINT } from './monitoring/types';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function createHealthyPayloads() {
  return {
    status: {
      publicGroupList: [
        {
          name: 'Core Infra',
          monitorList: [
            {
              id: 1,
              name: 'eu-edge-01 192.168.10.20',
              ip: '203.0.113.10',
              cpu: 92,
              ram: 80,
            },
            {
              id: 2,
              name: 'eu-bot-01',
              hostname: 'private.internal.lan',
            },
          ],
        },
      ],
      incident: null,
    },
    heartbeats: {
      heartbeatList: {
        '1': [
          {
            status: 1,
            time: '2026-12-24 12:30:00.000',
            msg: '200 - OK from 10.0.0.5 CPU: 75%',
            ping: 22,
          },
        ],
        '2': [
          {
            status: 1,
            time: '2026-12-24 12:31:00.000',
            msg: 'OK',
            ping: 38,
          },
        ],
      },
      uptimeList: {
        '1_24': 1,
        '1_720': 0.999,
        '2_24': 0.995,
        '2_720': 0.995,
      },
    },
  };
}

function mockKumaFetch(
  handler: (url: string) => Promise<Response> | Response,
) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const url = typeof input === 'string' ? input : input.toString();
    if (url !== KUMA_STATUS_ENDPOINT && url !== KUMA_HEARTBEATS_ENDPOINT) {
      throw new Error(`Unexpected non-proxy request: ${url}`);
    }
    return handler(url);
  });
}

describe('Live Uptime Kuma monitoring UI', () => {
  beforeEach(() => {
    vi.spyOn(window.navigator, 'language', 'get').mockReturnValue('ru-RU');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows honest loading state before proxy responses resolve', () => {
    mockKumaFetch(() => new Promise<Response>(() => {}));

    render(<App />);

    const nav = screen.getByRole('navigation', { name: 'Основная навигация' });
    const badge = within(nav).getByRole('status');
    expect(badge).toHaveTextContent('Проверка статуса');
    expect(badge.textContent).not.toMatch(/\d+(\.\d+)?%/);

    const section = screen.getByRole('region', { name: 'Статус серверов' });
    expect(section).toHaveAttribute('id', 'status');
    expect(within(section).getByText('Загрузка данных мониторинга…')).toBeInTheDocument();
  });

  it('renders healthy monitoring KPIs, node cards, and synced header badge without leaking IPs or CPU/RAM', async () => {
    const payloads = createHealthyPayloads();
    const fetchSpy = mockKumaFetch((url) =>
      jsonResponse(
        url === KUMA_STATUS_ENDPOINT ? payloads.status : payloads.heartbeats,
      ),
    );

    render(<App />);

    const section = screen.getByRole('region', { name: 'Статус серверов' });
    expect(await within(section).findByText('eu-edge-01')).toBeInTheDocument();
    expect(within(section).getByText('eu-bot-01')).toBeInTheDocument();
    expect(within(section).getAllByText('Core Infra')).toHaveLength(2);
    expect(within(section).getByText('2/2')).toBeInTheDocument();
    expect(within(section).getByText(/99\.7%/)).toBeInTheDocument();
    expect(within(section).getByText(/30\s*мс/)).toBeInTheDocument();
    expect(within(section).getByText(/22\s*мс/)).toBeInTheDocument();
    expect(within(section).getByText(/38\s*мс/)).toBeInTheDocument();

    const nav = screen.getByRole('navigation', { name: 'Основная навигация' });
    const badge = within(nav).getByRole('status');
    expect(badge).toHaveTextContent('Все узлы в сети');
    expect(badge).toHaveTextContent('99.7%');

    const bodyText = document.body.textContent ?? '';
    expect(bodyText).not.toMatch(/192\.168\.10\.20/);
    expect(bodyText).not.toMatch(/203\.0\.113\.10/);
    expect(bodyText).not.toMatch(/10\.0\.0\.5/);
    expect(bodyText).not.toMatch(/private\.internal\.lan/i);
    expect(bodyText).not.toMatch(/CPU:|RAM:/i);

    for (const [calledUrl] of fetchSpy.mock.calls) {
      expect(String(calledUrl)).toMatch(/^\/api\/kuma\/(status|heartbeats)$/);
    }
  });

  it('renders degraded state with warnings and sanitized incident note', async () => {
    mockKumaFetch((url) =>
      url === KUMA_STATUS_ENDPOINT
        ? jsonResponse({
            publicGroupList: [
              {
                name: 'Edge',
                monitorList: [
                  { id: 1, name: 'edge-01' },
                  { id: 2, name: 'edge-02' },
                ],
              },
            ],
            incident: {
              title: 'Scheduled work',
              content: 'Maintenance on 192.168.1.99 node',
            },
          })
        : jsonResponse({
            heartbeatList: {
              '1': [{ status: 1, time: '2026-12-24 12:30:00.000', ping: 25 }],
              '2': [{ status: 3, time: '2026-12-24 12:31:00.000', ping: null }],
            },
            uptimeList: { '1_720': 0.998, '2_720': 0.99 },
          }),
    );

    render(<App />);

    const section = screen.getByRole('region', { name: 'Статус серверов' });
    expect(await within(section).findByText('Есть предупреждения')).toBeInTheDocument();
    expect(within(section).getByText('Обслуживание')).toBeInTheDocument();
    expect(within(section).getByText(/Scheduled work/i)).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/192\.168\.1\.99/);

    const nav = screen.getByRole('navigation', { name: 'Основная навигация' });
    expect(within(nav).getByRole('status')).toHaveTextContent('Есть предупреждения');
  });

  it('renders outage state when any monitor is down', async () => {
    mockKumaFetch((url) =>
      url === KUMA_STATUS_ENDPOINT
        ? jsonResponse({
            publicGroupList: [
              { name: 'Edge', monitorList: [{ id: 1, name: 'edge-down' }] },
            ],
          })
        : jsonResponse({
            heartbeatList: {
              '1': [{ status: 0, time: '2026-12-24 12:30:00.000', ping: null }],
            },
            uptimeList: { '1_720': 0.85 },
          }),
    );

    render(<App />);

    const section = screen.getByRole('region', { name: 'Статус серверов' });
    expect(await within(section).findByText('Обнаружен сбой')).toBeInTheDocument();
    expect(within(section).getByText('Недоступен')).toBeInTheDocument();
    expect(within(section).getByText('0/1')).toBeInTheDocument();

    const nav = screen.getByRole('navigation', { name: 'Основная навигация' });
    expect(within(nav).getByRole('status')).toHaveTextContent('Обнаружен сбой');
  });

  it('renders honest unconfigured state without fake metrics when proxy reports unconfigured', async () => {
    mockKumaFetch(() => jsonResponse({ status: 'unconfigured' }, 503));

    render(<App />);

    const section = screen.getByRole('region', { name: 'Статус серверов' });
    expect(
      await within(section).findByText('Uptime Kuma не подключён'),
    ).toBeInTheDocument();
    expect(section.textContent).not.toMatch(/\d+(\.\d+)?%/);

    const nav = screen.getByRole('navigation', { name: 'Основная навигация' });
    expect(within(nav).getByRole('status')).toHaveTextContent(
      'Мониторинг не настроен',
    );
  });

  it('renders honest unavailable state on error and recovers when clicking Retry', async () => {
    const user = userEvent.setup();
    const payloads = createHealthyPayloads();
    let shouldFail = true;

    mockKumaFetch((url) => {
      if (shouldFail) {
        return jsonResponse({ error: 'bad_gateway' }, 502);
      }
      return jsonResponse(
        url === KUMA_STATUS_ENDPOINT ? payloads.status : payloads.heartbeats,
      );
    });

    render(<App />);

    const section = screen.getByRole('region', { name: 'Статус серверов' });
    expect(
      await within(section).findByText('Данные мониторинга временно недоступны'),
    ).toBeInTheDocument();
    expect(section.textContent).not.toMatch(/\d+(\.\d+)?%/);

    const nav = screen.getByRole('navigation', { name: 'Основная навигация' });
    expect(within(nav).getByRole('status')).toHaveTextContent('Статус недоступен');

    shouldFail = false;
    await user.click(within(section).getByRole('button', { name: 'Повторить' }));

    await waitFor(() => {
      expect(within(section).getByText('eu-edge-01')).toBeInTheDocument();
    });
    expect(within(nav).getByRole('status')).toHaveTextContent('Все узлы в сети');
  });

  it('switches monitoring copy and badge text seamlessly between RU and EN', async () => {
    const user = userEvent.setup();
    const payloads = createHealthyPayloads();
    mockKumaFetch((url) =>
      jsonResponse(
        url === KUMA_STATUS_ENDPOINT ? payloads.status : payloads.heartbeats,
      ),
    );

    render(<App />);

    const section = screen.getByRole('region', { name: 'Статус серверов' });
    expect(await within(section).findByText('eu-edge-01')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'EN' }));

    const enSection = screen.getByRole('region', { name: 'Server Status' });
    expect(within(enSection).getAllByText('30d Uptime')).toHaveLength(3);
    expect(within(enSection).getByText('Average Ping')).toBeInTheDocument();
    expect(within(enSection).getByText('Active Nodes')).toBeInTheDocument();
    expect(within(enSection).getByText('Last Check')).toBeInTheDocument();
    expect(within(enSection).getAllByText('Online')).toHaveLength(2);
    expect(within(enSection).getByText(/30\s*ms/)).toBeInTheDocument();

    const nav = screen.getByRole('navigation', { name: 'Primary navigation' });
    expect(within(nav).getByRole('status')).toHaveTextContent('All nodes online');
  });

  it('renders honest empty state when status page has zero monitors', async () => {
    mockKumaFetch((url) =>
      url === KUMA_STATUS_ENDPOINT
        ? jsonResponse({ publicGroupList: [] })
        : jsonResponse({ heartbeatList: {}, uptimeList: {} }),
    );

    render(<App />);

    const section = screen.getByRole('region', { name: 'Статус серверов' });
    expect(
      await within(section).findByText('Нет доступных мониторов'),
    ).toBeInTheDocument();
    expect(within(section).getByText('0/0')).toBeInTheDocument();
  });
});
