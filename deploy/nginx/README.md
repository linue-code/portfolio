# Хостовый edge-прокси для `quammax.bond` (Nginx + Certbot TLS)

Контейнер портфолио слушает только loopback (`127.0.0.1:8080`) под непривилегированным пользователем (`uid=101`). Публичный HTTPS-трафик принимает хостовый Nginx с сертификатами Let's Encrypt (Certbot).

## Предварительные требования

- DNS-записи `A` (и при наличии `AAAA`) для `quammax.bond` и `www.quammax.bond` указывают на сервер.
- На сервере установлены Docker Engine + Docker Compose plugin, Nginx и Certbot.
- Открыты порты `80/tcp` и `443/tcp` (порт `8080/tcp` наружу открывать **не нужно**).

## 1. Настройка и запуск контейнера

```bash
cp .env.example .env
# Заполните UPTIME_KUMA_URL и UPTIME_KUMA_SLUG (или оставьте пустыми для режима unconfigured).
docker compose up -d --build
```

Проверка локального контейнера:

```bash
curl -i http://127.0.0.1:8080/healthz
curl -i http://127.0.0.1:8080/api/kuma/status
```

- Если `UPTIME_KUMA_URL` и `UPTIME_KUMA_SLUG` не заданы, `/api/kuma/status` и `/api/kuma/heartbeats` возвращают `503` JSON `{"status":"unconfigured","error":"unconfigured"}` — контейнер стартует без ошибок, а UI показывает честное состояние «Не настроено».
- Если переменные заданы и корректны, разрешены только `GET`/`HEAD` на `/api/kuma/status` и `/api/kuma/heartbeats`; любые другие пути `/api/kuma/*` возвращают `404` JSON, другие HTTP-методы — `405` JSON.

## 2. Первичное получение сертификата Let's Encrypt

Пока файлы `/etc/letsencrypt/live/quammax.bond/fullchain.pem` и `privkey.pem` не существуют, Nginx не пройдёт `nginx -t` с блоками `listen 443 ssl`. Создайте каталог для ACME challenge и получите сертификат:

```bash
sudo mkdir -p /var/www/certbot
sudo certbot certonly --webroot -w /var/www/certbot \
  -d quammax.bond -d www.quammax.bond
```

(Если Nginx на порту 80 ещё не обслуживает `/.well-known/acme-challenge/`, сначала включите только первый `server`-блок на порт `80` из [`quammax.bond.conf`](./quammax.bond.conf), выполните `sudo nginx -t && sudo systemctl reload nginx`, затем запустите `certbot certonly`.)

## 3. Подключение полного edge-конфига

```bash
sudo cp deploy/nginx/quammax.bond.conf /etc/nginx/sites-available/quammax.bond.conf
sudo ln -sf /etc/nginx/sites-available/quammax.bond.conf /etc/nginx/sites-enabled/quammax.bond.conf
sudo nginx -t
sudo systemctl reload nginx
```

> Примечание: в Nginx **1.25.1+** директива `listen 443 ssl http2;` помечена как deprecated (в пользу `listen 443 ssl;` + `http2 on;`), но оставлена в примере для совместимости с Debian 12 / Ubuntu 22.04–24.04. При желании замените её на `http2 on;` в вашем окружении.

## 4. Автопродление сертификатов

```bash
sudo certbot renew --dry-run
```

Убедитесь, что таймер продления перезагружает Nginx после обновления сертификата (например, через deploy-hook `/etc/letsencrypt/renewal-hooks/deploy/reload-nginx.sh` с `systemctl reload nginx`).

## Безопасность

- Порт контейнера привязан строго к `127.0.0.1:${PORT:-8080}:8080`.
- `docker-compose.yml` запускает контейнер с `read_only: true`, `tmpfs: /tmp`, `no-new-privileges:true` и `cap_drop: [ALL]`.
- Внутренние URL, токены, cookies и заголовки `Authorization` не передаются в Uptime Kuma и не возвращаются клиенту.
- Для `https://` upstream включена проверка сертификата (`proxy_ssl_verify on` с `/etc/ssl/certs/ca-certificates.crt`).
- Если используете порт в `.env`, отличный от `8080`, обновите `proxy_pass http://127.0.0.1:8080;` в `quammax.bond.conf`.
- Заголовок `Strict-Transport-Security` включайте после того, как убедитесь в корректной работе HTTPS на `quammax.bond` и `www.quammax.bond`.
