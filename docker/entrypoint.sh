#!/bin/sh
set -eu

RUNTIME_DIR="/tmp/nginx"
OUTPUT_CONF="${RUNTIME_DIR}/server.conf"
CONFIGURED_TEMPLATE="/etc/nginx/templates/kuma-configured.conf.template"
UNCONFIGURED_TEMPLATE="/etc/nginx/templates/kuma-unconfigured.conf.template"

mkdir -p \
    "${RUNTIME_DIR}" \
    /tmp/client_temp \
    /tmp/proxy_temp \
    /tmp/fastcgi_temp \
    /tmp/uwsgi_temp \
    /tmp/scgi_temp

has_newline() {
    case "$1" in
        *'
'*) return 0 ;;
        *) return 1 ;;
    esac
}

validate_kuma_url() {
    url="$1"

    [ -n "$url" ] || return 1
    has_newline "$url" && return 1

    # Allow at most one trailing slash after a pure origin.
    case "$url" in
        */) url="${url%/}" ;;
    esac

    # Require http(s) origin only: no userinfo, path, query, fragment, or config metacharacters.
    printf '%s' "$url" | grep -Eq '^https?://([A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?\.)*[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?(:[0-9]{1,5})?$' || return 1

    authority="${url#http://}"
    authority="${authority#https://}"

    case "$authority" in
        *:*)
            port="${authority##*:}"
            case "$port" in
                0*) return 1 ;;
            esac
            [ "$port" -ge 1 ] && [ "$port" -le 65535 ] || return 1
            ;;
    esac

    printf '%s' "$url"
}

validate_kuma_slug() {
    slug="$1"

    [ -n "$slug" ] || return 1
    has_newline "$slug" && return 1
    [ "${#slug}" -le 128 ] || return 1

    printf '%s' "$slug" | grep -Eq '^[A-Za-z0-9_-]+$' || return 1

    printf '%s' "$slug"
}

get_resolvers() {
    resolvers=""
    if [ -r /etc/resolv.conf ]; then
        resolvers="$(
            awk '
                $1 == "nameserver" && NF >= 2 {
                    ip = $2
                    if (ip ~ /^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$/) {
                        print ip
                    } else if (ip ~ /^[0-9A-Fa-f:]+$/ && ip ~ /:/) {
                        print "[" ip "]"
                    }
                }
            ' /etc/resolv.conf | awk '!seen[$0]++' | tr '\n' ' ' | sed 's/ *$//'
        )"
    fi

    if [ -z "$resolvers" ]; then
        resolvers="127.0.0.11"
    fi

    printf '%s' "$resolvers"
}

RAW_URL="${UPTIME_KUMA_URL:-}"
RAW_SLUG="${UPTIME_KUMA_SLUG:-}"

USE_CONFIGURED=0
KUMA_ORIGIN=""
KUMA_SLUG=""
KUMA_HOST_HEADER=""
KUMA_HOST=""

if [ -z "$RAW_URL" ] && [ -z "$RAW_SLUG" ]; then
    echo "entrypoint: UPTIME_KUMA_URL and UPTIME_KUMA_SLUG are unset; serving /api/kuma/* in unconfigured mode (HTTP 503)." >&2
elif [ -z "$RAW_URL" ] || [ -z "$RAW_SLUG" ]; then
    echo "entrypoint: warning: both UPTIME_KUMA_URL and UPTIME_KUMA_SLUG must be set; serving /api/kuma/* in unconfigured mode (HTTP 503)." >&2
else
    if ! KUMA_ORIGIN="$(validate_kuma_url "$RAW_URL")"; then
        echo "entrypoint: warning: invalid UPTIME_KUMA_URL format (expected http:// or https:// origin without path/query/userinfo); serving /api/kuma/* in unconfigured mode (HTTP 503)." >&2
    elif ! KUMA_SLUG="$(validate_kuma_slug "$RAW_SLUG")"; then
        echo "entrypoint: warning: invalid UPTIME_KUMA_SLUG format (expected [A-Za-z0-9_-]+); serving /api/kuma/* in unconfigured mode (HTTP 503)." >&2
    else
        KUMA_HOST_HEADER="${KUMA_ORIGIN#http://}"
        KUMA_HOST_HEADER="${KUMA_HOST_HEADER#https://}"
        KUMA_HOST="${KUMA_HOST_HEADER%%:*}"
        USE_CONFIGURED=1
    fi
fi

if [ "$USE_CONFIGURED" -eq 1 ]; then
    RESOLVERS="$(get_resolvers)"
    sed \
        -e "s|__RESOLVERS__|${RESOLVERS}|g" \
        -e "s|__KUMA_ORIGIN__|${KUMA_ORIGIN}|g" \
        -e "s|__KUMA_SLUG__|${KUMA_SLUG}|g" \
        -e "s|__KUMA_HOST__|${KUMA_HOST}|g" \
        -e "s|__KUMA_HOST_HEADER__|${KUMA_HOST_HEADER}|g" \
        "${CONFIGURED_TEMPLATE}" > "${OUTPUT_CONF}"
    echo "entrypoint: configured read-only /api/kuma/ proxy." >&2
else
    cp "${UNCONFIGURED_TEMPLATE}" "${OUTPUT_CONF}"
fi

exec "$@"
