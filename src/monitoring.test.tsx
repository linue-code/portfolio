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

function createMultiGroupPayloads() {
  return {
    status: {
      publicGroupList: [
        {
          name: 'Core Infra',
          monitorList: [
            { id: 1, name: 'eu-edge-01' },
            { id: 2, name: 'eu-bot-01' },
          ],
        },
        {
          name: 'Databases',
          monitorList: [{ id: 3, name: 'pg-primary-01' }],
        },
      ],
      incident: null,
    },
    heartbeats: {
      heartbeatList: {
        '1': [
          {
            status: 1,
            time: '2026-12-24 12:20:00.000',
            msg: 'OK',
            ping: 21,
          },
          {
            status: 1,
            time: '2026-12-24 12:30:00.000',
            msg: '200 - OK',
            ping: 22,
          },
        ],
        '2': [
          {
            status: 2,
            time: '2026-12-24 12:25:00.000',
            msg: 'Waiting for response',
            ping: null,
          },
          {
            status: 3,
            time: '2026-12-24 12:31:00.000',
            msg: 'Scheduled upgrade on 192.168.10.5',
            ping: 48,
          },
        ],
        '3': [
          {
            status: 0,
            time: '2026-12-24 12:32:00.000',
            msg: 'Connection timeout',
            ping: null,
          },
        ],
      },
      uptimeList: {
        '1_24': 1,
        '1_720': 0.999,
        '2_24': 0.985,
        '2_720': 0.975,
        '3_24': 0.92,
        '3_720': 0.955,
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
    const firstCard = await within(section).findByRole('button', {
      name: /eu-edge-01/,
    });
    const secondCard = within(section).getByRole('button', {
      name: /eu-bot-01/,
    });
    expect(within(firstCard).getByText('Core Infra')).toBeInTheDocument();
    expect(within(secondCard).getByText('Core Infra')).toBeInTheDocument();
    expect(within(section).getByText('2/2')).toBeInTheDocument();
    expect(within(section).getByText(/99\.7%/)).toBeInTheDocument();
    expect(within(section).getByText(/30\s*мс/)).toBeInTheDocument();
    expect(within(firstCard).getByText(/22\s*мс/)).toBeInTheDocument();
    expect(within(secondCard).getByText(/38\s*мс/)).toBeInTheDocument();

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
    expect(
      within(
        within(section).getByRole('button', { name: /edge-down/ }),
      ).getByText('Недоступен'),
    ).toBeInTheDocument();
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
      expect(
        within(section).getByRole('button', { name: /eu-edge-01/ }),
      ).toBeInTheDocument();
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
    expect(
      await within(section).findByRole('button', { name: /eu-edge-01/ }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'EN' }));

    const enSection = screen.getByRole('region', { name: 'Server Status' });
    expect(within(enSection).getAllByText('30d Uptime')).toHaveLength(4);
    expect(within(enSection).getByText('24h Uptime')).toBeInTheDocument();
    expect(within(enSection).getByText('Average Ping')).toBeInTheDocument();
    expect(within(enSection).getByText('Active Nodes')).toBeInTheDocument();
    expect(within(enSection).getByText('Last Check')).toBeInTheDocument();
    expect(within(enSection).getAllByText('Online')).toHaveLength(3);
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

  it('builds group filter tabs dynamically from Uptime Kuma groups and filters visible cards', async () => {
    const user = userEvent.setup();
    const payloads = createMultiGroupPayloads();
    mockKumaFetch((url) =>
      jsonResponse(
        url === KUMA_STATUS_ENDPOINT ? payloads.status : payloads.heartbeats,
      ),
    );

    render(<App />);

    const section = screen.getByRole('region', { name: 'Статус серверов' });
    const filters = await within(section).findByRole('group', {
      name: 'Фильтр групп мониторинга',
    });

    const allTab = within(filters).getByRole('button', { name: 'Все' });
    const coreTab = within(filters).getByRole('button', { name: 'Core Infra' });
    const dbTab = within(filters).getByRole('button', { name: 'Databases' });

    expect(allTab).toHaveAttribute('aria-pressed', 'true');
    expect(coreTab).toHaveAttribute('aria-pressed', 'false');
    expect(dbTab).toHaveAttribute('aria-pressed', 'false');

    expect(within(section).getByRole('button', { name: /eu-edge-01/ })).toBeInTheDocument();
    expect(within(section).getByRole('button', { name: /eu-bot-01/ })).toBeInTheDocument();
    expect(within(section).getByRole('button', { name: /pg-primary-01/ })).toBeInTheDocument();

    await user.click(dbTab);

    expect(dbTab).toHaveAttribute('aria-pressed', 'true');
    expect(allTab).toHaveAttribute('aria-pressed', 'false');
    expect(within(section).queryByRole('button', { name: /eu-edge-01/ })).not.toBeInTheDocument();
    expect(within(section).queryByRole('button', { name: /eu-bot-01/ })).not.toBeInTheDocument();
    expect(within(section).getByRole('button', { name: /pg-primary-01/ })).toBeInTheDocument();

    await user.click(coreTab);

    expect(coreTab).toHaveAttribute('aria-pressed', 'true');
    expect(within(section).getByRole('button', { name: /eu-edge-01/ })).toBeInTheDocument();
    expect(within(section).getByRole('button', { name: /eu-bot-01/ })).toBeInTheDocument();
    expect(within(section).queryByRole('button', { name: /pg-primary-01/ })).not.toBeInTheDocument();

    await user.click(allTab);

    expect(within(section).getByRole('button', { name: /eu-edge-01/ })).toBeInTheDocument();
    expect(within(section).getByRole('button', { name: /pg-primary-01/ })).toBeInTheDocument();
  });

  it('updates featured telemetry panel on mouse and keyboard selection and falls back on group filter change', async () => {
    const user = userEvent.setup();
    const payloads = createMultiGroupPayloads();
    mockKumaFetch((url) =>
      jsonResponse(
        url === KUMA_STATUS_ENDPOINT ? payloads.status : payloads.heartbeats,
      ),
    );

    render(<App />);

    const section = screen.getByRole('region', { name: 'Статус серверов' });
    const firstCard = await within(section).findByRole('button', {
      name: /eu-edge-01/,
    });
    const secondCard = within(section).getByRole('button', {
      name: /eu-bot-01/,
    });
    const thirdCard = within(section).getByRole('button', {
      name: /pg-primary-01/,
    });

    // First node selected by default
    expect(firstCard).toHaveAttribute('aria-pressed', 'true');
    expect(secondCard).toHaveAttribute('aria-pressed', 'false');

    const panel = within(section).getByRole('region', {
      name: 'eu-edge-01',
    });
    expect(within(panel).getByText('Core Infra')).toBeInTheDocument();
    expect(within(panel).getByText('В сети')).toBeInTheDocument();
    expect(within(panel).getByText(/^22\s*мс$/)).toBeInTheDocument();
    expect(within(panel).getByText('100%')).toBeInTheDocument();
    expect(within(panel).getByText('99.9%')).toBeInTheDocument();
    expect(within(panel).getByText('200 - OK')).toBeInTheDocument();

    // Select second card by click — displays sanitized incident note
    await user.click(secondCard);
    expect(secondCard).toHaveAttribute('aria-pressed', 'true');
    expect(firstCard).toHaveAttribute('aria-pressed', 'false');

    const secondPanel = within(section).getByRole('region', {
      name: 'eu-bot-01',
    });
    expect(within(secondPanel).getByText('Обслуживание')).toBeInTheDocument();
    expect(within(secondPanel).getByText(/^48\s*мс$/)).toBeInTheDocument();
    expect(within(secondPanel).getByText('98.5%')).toBeInTheDocument();
    expect(within(secondPanel).getByText('97.5%')).toBeInTheDocument();
    expect(within(secondPanel).getByText(/Scheduled upgrade/i)).toBeInTheDocument();
    expect(secondPanel.textContent).not.toMatch(/192\.168\.10\.5/);

    // Select third card via keyboard (Enter / Space)
    thirdCard.focus();
    await user.keyboard('{Enter}');
    expect(thirdCard).toHaveAttribute('aria-pressed', 'true');
    const thirdPanel = within(section).getByRole('region', {
      name: 'pg-primary-01',
    });
    expect(within(thirdPanel).getByText('Databases')).toBeInTheDocument();
    expect(within(thirdPanel).getByText('Недоступен')).toBeInTheDocument();
    expect(within(thirdPanel).getByText('92%')).toBeInTheDocument();
    expect(within(thirdPanel).getByText('95.5%')).toBeInTheDocument();
    expect(within(thirdPanel).getByText('Connection timeout')).toBeInTheDocument();

    // Filter out selected node — panel falls back to first visible node in filtered group
    const filters = within(section).getByRole('group', {
      name: 'Фильтр групп мониторинга',
    });
    await user.click(within(filters).getByRole('button', { name: 'Core Infra' }));

    expect(within(section).getByRole('region', { name: 'eu-edge-01' })).toBeInTheDocument();
    expect(
      within(section).getByRole('button', { name: /eu-edge-01/ }),
    ).toHaveAttribute('aria-pressed', 'true');
  });

  it('shows localized status note fallback when a monitor has no incident message', async () => {
    mockKumaFetch((url) =>
      url === KUMA_STATUS_ENDPOINT
        ? jsonResponse({
            publicGroupList: [
              {
                name: 'Edge',
                monitorList: [
                  { id: 1, name: 'quiet-ok' },
                  { id: 2, name: 'quiet-down' },
                ],
              },
            ],
          })
        : jsonResponse({
            heartbeatList: {
              '1': [{ status: 1, time: '2026-12-24 12:30:00.000', ping: 12 }],
              '2': [{ status: 0, time: '2026-12-24 12:30:00.000', ping: null }],
            },
            uptimeList: { '1_24': 1, '1_720': 1, '2_24': 0.5, '2_720': 0.8 },
          }),
    );

    const user = userEvent.setup();
    render(<App />);

    const section = screen.getByRole('region', { name: 'Статус серверов' });
    const okPanel = await within(section).findByRole('region', {
      name: 'quiet-ok',
    });
    expect(
      within(okPanel).getByText('Активных инцидентов не зафиксировано.'),
    ).toBeInTheDocument();

    const downCard = within(section).getByRole('button', {
      name: /quiet-down/,
    });
    downCard.focus();
    await user.keyboard(' ');

    const downPanel = within(section).getByRole('region', {
      name: 'quiet-down',
    });
    expect(
      within(downPanel).getByText(
        'Узел не отвечает на проверки. Проверьте состояние сервиса позже.',
      ),
    ).toBeInTheDocument();
  });

  it('renders color-coded heartbeat bar chart with accessible labels and honest count caption', async () => {
    const user = userEvent.setup();
    const payloads = createMultiGroupPayloads();
    mockKumaFetch((url) =>
      jsonResponse(
        url === KUMA_STATUS_ENDPOINT ? payloads.status : payloads.heartbeats,
      ),
    );

    render(<App />);

    const section = screen.getByRole('region', { name: 'Статус серверов' });
    const panel = await within(section).findByRole('region', {
      name: 'eu-edge-01',
    });

    const chart = within(panel).getByRole('list', {
      name: 'История проверок',
    });
    const bars = within(chart).getAllByRole('listitem');
    expect(bars).toHaveLength(2);
    expect(bars[0]).toHaveAttribute('title', expect.stringContaining('В сети'));
    expect(bars[0]).toHaveAttribute('title', expect.stringContaining('21 мс'));
    expect(bars[0]).toHaveAttribute('tabindex', '0');
    expect(bars[0].querySelector('.sr-only')).toHaveTextContent(/21 мс/);
    expect(bars[1]).toHaveAttribute('title', expect.stringContaining('22 мс'));
    expect(
      within(panel).getByText(
        'Последние 2 проверки от Uptime Kuma · аптайм 30 дн.: 99.9%',
      ),
    ).toBeInTheDocument();

    // Switch to node with pending + maintenance heartbeats
    await user.click(within(section).getByRole('button', { name: /eu-bot-01/ }));
    const secondPanel = within(section).getByRole('region', {
      name: 'eu-bot-01',
    });
    const secondBars = within(
      within(secondPanel).getByRole('list', { name: 'История проверок' }),
    ).getAllByRole('listitem');
    expect(secondBars).toHaveLength(2);
    expect(secondBars[0]).toHaveAttribute(
      'aria-label',
      expect.stringContaining('Ожидание'),
    );
    expect(secondBars[1]).toHaveAttribute(
      'aria-label',
      expect.stringContaining('Обслуживание'),
    );
    expect(secondBars[1]).toHaveAttribute(
      'aria-label',
      expect.stringContaining('48 мс'),
    );
    expect(
      within(secondPanel).getByText(
        'Последние 2 проверки от Uptime Kuma · аптайм 30 дн.: 97.5%',
      ),
    ).toBeInTheDocument();

    // Switch to node with down heartbeat
    await user.click(
      within(section).getByRole('button', { name: /pg-primary-01/ }),
    );
    const thirdPanel = within(section).getByRole('region', {
      name: 'pg-primary-01',
    });
    const thirdBars = within(
      within(thirdPanel).getByRole('list', { name: 'История проверок' }),
    ).getAllByRole('listitem');
    expect(thirdBars).toHaveLength(1);
    expect(thirdBars[0]).toHaveAttribute(
      'aria-label',
      expect.stringContaining('Недоступен'),
    );
    expect(
      within(thirdPanel).getByText(
        'Последняя 1 проверка от Uptime Kuma · аптайм 30 дн.: 95.5%',
      ),
    ).toBeInTheDocument();
  });

  it('shows honest empty fallback when a node has no heartbeats', async () => {
    mockKumaFetch((url) =>
      url === KUMA_STATUS_ENDPOINT
        ? jsonResponse({
            publicGroupList: [
              { name: 'Edge', monitorList: [{ id: 1, name: 'bare-node' }] },
            ],
          })
        : jsonResponse({
            heartbeatList: { '1': [] },
            uptimeList: { '1_24': 1, '1_720': 1 },
          }),
    );

    render(<App />);

    const section = screen.getByRole('region', { name: 'Статус серверов' });
    const panel = await within(section).findByRole('region', {
      name: 'bare-node',
    });
    expect(
      within(panel).getByText('Нет данных о последних проверках.'),
    ).toBeInTheDocument();
    expect(
      within(panel).queryByRole('list', { name: 'История проверок' }),
    ).not.toBeInTheDocument();
  });

  it('issues a real repeat request on manual refresh, shows refreshing state, and updates metrics, badge, and timestamp', async () => {
    const user = userEvent.setup();
    let callBatch = 0;
    let resolveSecondStatus: ((res: Response) => void) | null = null;

    const initialPayloads = createHealthyPayloads();
    const refreshedPayloads = {
      status: {
        publicGroupList: [
          {
            name: 'Core Infra',
            monitorList: [
              { id: 1, name: 'eu-edge-01' },
              { id: 2, name: 'eu-bot-01' },
            ],
          },
        ],
        incident: null,
      },
      heartbeats: {
        heartbeatList: {
          '1': [
            { status: 1, time: '2026-12-24 12:30:00.000', msg: 'OK', ping: 22 },
            { status: 1, time: '2026-12-24 14:45:00.000', msg: 'Fresh check', ping: 15 },
          ],
          '2': [
            { status: 0, time: '2026-12-24 14:45:00.000', msg: 'Down now', ping: null },
          ],
        },
        uptimeList: {
          '1_24': 1,
          '1_720': 0.999,
          '2_24': 0.9,
          '2_720': 0.94,
        },
      },
    };

    const fetchSpy = mockKumaFetch((url) => {
      const current =
        url === KUMA_STATUS_ENDPOINT
          ? (callBatch += 1)
          : callBatch;
      if (current === 1) {
        return jsonResponse(
          url === KUMA_STATUS_ENDPOINT
            ? initialPayloads.status
            : initialPayloads.heartbeats,
        );
      }
      if (url === KUMA_STATUS_ENDPOINT) {
        return new Promise<Response>((resolve) => {
          resolveSecondStatus = resolve;
        });
      }
      return jsonResponse(refreshedPayloads.heartbeats);
    });

    render(<App />);

    const section = screen.getByRole('region', { name: 'Статус серверов' });
    const nav = screen.getByRole('navigation', { name: 'Основная навигация' });

    const refreshButton = await within(section).findByRole('button', {
      name: 'Обновить',
    });
    const initialPanel = within(section).getByRole('region', {
      name: 'eu-edge-01',
    });
    expect(within(initialPanel).getByText(/^22\s*мс$/)).toBeInTheDocument();
    expect(within(nav).getByRole('status')).toHaveTextContent('Все узлы в сети');
    expect(fetchSpy).toHaveBeenCalledTimes(2);

    const expectedInitialTime = new Intl.DateTimeFormat('ru-RU', {
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(new Date('2026-12-24T12:31:00.000Z'));
    const expectedRefreshedTime = new Intl.DateTimeFormat('ru-RU', {
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(new Date('2026-12-24T14:45:00.000Z'));
    expect(within(section).getByText(expectedInitialTime)).toBeInTheDocument();

    // Trigger manual refresh and verify in-flight state
    await user.click(refreshButton);
    const refreshingButton = within(section).getByRole('button', {
      name: 'Обновление…',
    });
    expect(refreshingButton).toBeDisabled();
    expect(fetchSpy).toHaveBeenCalledTimes(4);

    // Resolve second request
    resolveSecondStatus!(jsonResponse(refreshedPayloads.status));

    await waitFor(() => {
      expect(
        within(section).getByRole('button', { name: 'Обновить' }),
      ).not.toBeDisabled();
    });

    const refreshedPanel = within(section).getByRole('region', {
      name: 'eu-edge-01',
    });
    expect(within(refreshedPanel).getByText(/^15\s*мс$/)).toBeInTheDocument();
    expect(
      within(refreshedPanel).getByText(
        'Последние 2 проверки от Uptime Kuma · аптайм 30 дн.: 99.9%',
      ),
    ).toBeInTheDocument();
    expect(within(section).getByText('1/2')).toBeInTheDocument();
    expect(within(section).getByText(expectedRefreshedTime)).toBeInTheDocument();
    expect(within(nav).getByRole('status')).toHaveTextContent('Обнаружен сбой');
  });

  it('transitions to honest unavailable state without stale metrics when manual refresh fails', async () => {
    const user = userEvent.setup();
    const payloads = createHealthyPayloads();
    let shouldFail = false;

    mockKumaFetch((url) => {
      if (shouldFail) {
        return jsonResponse({ error: 'upstream_down' }, 502);
      }
      return jsonResponse(
        url === KUMA_STATUS_ENDPOINT ? payloads.status : payloads.heartbeats,
      );
    });

    render(<App />);

    const section = screen.getByRole('region', { name: 'Статус серверов' });
    const nav = screen.getByRole('navigation', { name: 'Основная навигация' });

    const refreshButton = await within(section).findByRole('button', {
      name: 'Обновить',
    });
    expect(within(nav).getByRole('status')).toHaveTextContent('Все узлы в сети');

    shouldFail = true;
    await user.click(refreshButton);

    expect(
      await within(section).findByText('Данные мониторинга временно недоступны'),
    ).toBeInTheDocument();
    expect(section.textContent).not.toMatch(/\d+(\.\d+)?%/);
    expect(
      within(section).queryByRole('region', { name: 'eu-edge-01' }),
    ).not.toBeInTheDocument();
    expect(within(nav).getByRole('status')).toHaveTextContent('Статус недоступен');
  });

  it('switches interactive controls and heartbeat caption cleanly to EN', async () => {
    const user = userEvent.setup();
    const payloads = createMultiGroupPayloads();
    mockKumaFetch((url) =>
      jsonResponse(
        url === KUMA_STATUS_ENDPOINT ? payloads.status : payloads.heartbeats,
      ),
    );

    render(<App />);

    const section = screen.getByRole('region', { name: 'Статус серверов' });
    await within(section).findByRole('button', { name: 'Обновить' });

    await user.click(screen.getByRole('button', { name: 'EN' }));

    const enSection = screen.getByRole('region', { name: 'Server Status' });
    expect(
      within(enSection).getByRole('button', { name: 'Refresh' }),
    ).toBeInTheDocument();
    const filters = within(enSection).getByRole('group', {
      name: 'Filter monitor groups',
    });
    expect(
      within(filters).getByRole('button', { name: 'All' }),
    ).toBeInTheDocument();
    expect(
      within(enSection).getByText(
        'Last 2 checks from Uptime Kuma · 30d uptime: 99.9%',
      ),
    ).toBeInTheDocument();
  });
});
