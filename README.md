# Linue — Портфолио DevOps-инженера (`quammax.bond`)

Двуязычное (**RU / EN**) одностраничное портфолио **Linue** (Junior DevOps Engineer с базовым знанием Python) в светлой и тёмной **glassmorphism**-темах.

Проект строится вокруг прозрачности и реальной инфраструктуры:
- **Никаких фейковых метрик и сырых IP-адресов**: статус серверов поступает напрямую из публичной статус-страницы **Uptime Kuma** через read-only Nginx-прокси (`/api/kuma/status`, `/api/kuma/heartbeats`).
- Если `UPTIME_KUMA_URL` и `UPTIME_KUMA_SLUG` не заданы, контейнер работает штатно, прокси возвращает `503 JSON` (`unconfigured`), а интерфейс честно отображает состояние «Не настроено».
- Вся сборка и шрифты локальные — без внешних CDN.
- Контейнер запускается от непривилегированного пользователя (`uid=101`) с read-only корневой ФС и сброшенными capabilities.

## Структура репозитория

- `src/` — фронтенд на React, TypeScript, Tailwind CSS и Vitest.
- `Dockerfile`, `docker/`, `docker-compose.yml`, `.env.example` — multi-stage unprivileged образ, entrypoint-валидация и read-only `/api/kuma/` Nginx-прокси.
- `deploy/nginx/` — шаблон и инструкция для хостового edge Nginx + Certbot TLS на `quammax.bond`.
- `.github/workflows/ci.yml` — GitHub Actions pipeline (проверки, Docker/Nginx smoke, публикация в GHCR и opt-in SSH-деплой).

## Локальная разработка

Требуется **Node.js 22** (как в `Dockerfile` и CI).

```bash
npm ci
npm run dev
```

Доступные скрипты:

| Команда | Назначение |
| --- | --- |
| `npm run dev` | Запуск Vite dev-сервера |
| `npm run lint` | Проверка ESLint |
| `npm run typecheck` | Проверка типов TypeScript (`tsc -b --noEmit`) |
| `npm test` | Запуск тестов Vitest (однократный прогон) |
| `npm run test:watch` | Запуск Vitest в watch-режиме |
| `npm run build` | Production-сборка в `dist/` |
| `npm run preview` | Локальный предпросмотр собранного `dist/` |

## Docker и Docker Compose

Скопируйте `.env.example` в `.env` и при необходимости задайте переменные Uptime Kuma:

```bash
cp .env.example .env
# PORT=8080
# PORTFOLIO_IMAGE=ghcr.io/linue-code/portfolio:latest
# UPTIME_KUMA_URL=https://status.example.com
# UPTIME_KUMA_SLUG=default

docker compose up -d --build
```

Быстрая проверка контейнера:

```bash
curl -i http://127.0.0.1:8080/healthz
curl -i http://127.0.0.1:8080/api/kuma/status
```

Контейнер слушает только loopback (`127.0.0.1:${PORT:-8080}:8080`). Настройка публичного HTTPS через хостовый Nginx и Certbot описана в [`deploy/nginx/README.md`](deploy/nginx/README.md).

## CI/CD (GitHub Actions)

Workflow [`.github/workflows/ci.yml`](.github/workflows/ci.yml) запускается на `pull_request` в `main`, `push` в `main` и вручную через `workflow_dispatch`. По умолчанию используются минимальные права `permissions: contents: read`; `concurrency` отменяет устаревшие прогоны PR, не прерывая деплой `main`.

1. **`check`** (PR, `push`, `workflow_dispatch`):
   `npm ci` → `npm run lint` → `npm run typecheck` → `npm test` → `npm run build` на Node 22.
2. **`docker-smoke`** (PR, `push`, `workflow_dispatch`):
   - собирает локальный образ `portfolio-smoke:local`;
   - проверяет непривилегированного пользователя (`uid=101`);
   - проверяет `nginx -t` с пустыми `UPTIME_KUMA_*` и с валидными тестовыми значениями (`https://status.example.com`, `default`);
   - запускает контейнер с `--read-only`, `--tmpfs /tmp:rw,noexec,nosuid,size=16m,mode=1777`, `--cap-drop ALL`, `--security-opt no-new-privileges:true` и проверяет ответы `/`, `/healthz`, `/api/kuma/status` (`503`), `/api/kuma/heartbeats` (`503`), `/api/kuma/other` (`404`) и `POST /api/kuma/status` (`405`).
3. **`publish`** (только `push` в `main`, `needs: [check, docker-smoke]`):
   выдаёт точечные права `packages: write`, приводит имя репозитория к нижнему регистру и публикует образ в GHCR (`ghcr.io/<owner>/<repo>`) с тегами `latest` и `sha-<commit-sha>`.
4. **`deploy`** (только `push` в `main` **и** при явно включённой переменной `vars.ENABLE_SSH_DEPLOY == 'true'`, `needs: [publish]`):
   выключен по умолчанию. Не содержит хостов, пользователей, ключей или секретов в репозитории.

### Как включить opt-in SSH-деплой на `quammax.bond`

1. Подготовьте каталог на сервере (например, `/srv/portfolio`) с файлами `docker-compose.yml` и `.env` (с вашими `UPTIME_KUMA_URL` и `UPTIME_KUMA_SLUG`).
   - Если GHCR-пакет приватный, один раз авторизуйтесь на сервере через `docker login ghcr.io` с токеном, имеющим только право `read:packages` (или сделайте пакет публичным в настройках GHCR).
2. Создайте в репозитории **GitHub Environment** с именем `production` (рекомендуется включить Required reviewers и ограничить деплой веткой `main`).
3. Добавьте **Repository / Environment Secrets**:

   | Secret | Обязательный | Назначение |
   | --- | --- | --- |
   | `SSH_HOST` | Да | Домен или адрес целевого сервера для SSH |
   | `SSH_PORT` | Нет | SSH-порт (по умолчанию `22`) |
   | `SSH_USER` | Да | Пользователь для деплоя (с доступом к `docker compose` и `DEPLOY_PATH`) |
   | `SSH_KEY` | Да | Приватный SSH-ключ выделенного deploy-пользователя |
   | `SSH_KNOWN_HOSTS` | Да | Проверенная запись `known_hosts` сервера (`StrictHostKeyChecking=yes`) |
   | `DEPLOY_PATH` | Да | Абсолютный путь к каталогу с `docker-compose.yml` и `.env` |

   Получить запись `SSH_KNOWN_HOSTS` можно командой (обязательно сверьте fingerprint с вашим провайдером/сервером):

   ```bash
   ssh-keyscan -p <SSH_PORT> -H <SSH_HOST>
   ```

4. Для включения автодеплоя добавьте **Repository Variable**:
   - `ENABLE_SSH_DEPLOY` = `true`

   Чтобы временно отключить деплой, удалите переменную `ENABLE_SSH_DEPLOY` или измените её значение на `false`.

На этапе `deploy` workflow сначала проверяет наличие и формат параметров, подключается через стандартный OpenSSH с `StrictHostKeyChecking=yes`, передаёт неизменяемый тег `PORTFOLIO_IMAGE=ghcr.io/<owner>/<repo>:sha-<commit-sha>` и выполняет внутри `DEPLOY_PATH`:

```sh
docker compose pull
docker compose up -d --no-build --remove-orphans
```
