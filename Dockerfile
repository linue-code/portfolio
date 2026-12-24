# Stage 1: build static SPA assets
FROM node:22-alpine AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# Stage 2: unprivileged Nginx runtime serving static SPA + read-only /api/kuma/ proxy
FROM nginxinc/nginx-unprivileged:1.27-alpine AS runtime

USER root

RUN apk add --no-cache ca-certificates \
    && rm -rf /etc/nginx/conf.d/default.conf \
    && mkdir -p /etc/nginx/snippets /etc/nginx/templates /tmp/nginx \
    && chown -R 101:101 /tmp/nginx

COPY --from=build /app/dist /usr/share/nginx/html
COPY docker/nginx.conf /etc/nginx/nginx.conf
COPY docker/snippets/security-headers.conf /etc/nginx/snippets/security-headers.conf
COPY docker/snippets/kuma-proxy.conf /etc/nginx/snippets/kuma-proxy.conf
COPY docker/templates/kuma-configured.conf.template /etc/nginx/templates/kuma-configured.conf.template
COPY docker/templates/kuma-unconfigured.conf.template /etc/nginx/templates/kuma-unconfigured.conf.template
COPY docker/entrypoint.sh /usr/local/bin/entrypoint.sh

RUN chmod 0755 /usr/local/bin/entrypoint.sh \
    && chmod -R a+rX /usr/share/nginx/html /etc/nginx/nginx.conf /etc/nginx/snippets /etc/nginx/templates

USER 101

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD wget -qO- http://127.0.0.1:8080/healthz >/dev/null 2>&1 || exit 1

ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
CMD ["nginx", "-g", "daemon off;"]
