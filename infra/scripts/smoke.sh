#!/usr/bin/env bash
# Checagem rápida de ponta a ponta pelo Nginx: saúde, página e criação de sessão.
# Uso: ./infra/scripts/smoke.sh [URL_BASE]   (padrão: https://$DOMAIN ou http://localhost)
source "$(dirname "$0")/_common.sh"
if [ -n "${1:-}" ]; then BASE="$1"
elif [ "${DOMAIN:-localhost}" = "localhost" ]; then BASE="http://localhost:${HTTP_PORT:-80}"
else BASE="https://${DOMAIN}"; fi

fail() { echo "FALHOU: $*"; exit 1; }
echo "Base: $BASE"
curl -fsS "$BASE/healthz" | grep -q '"UP"' && echo "✓ /healthz UP" || fail "/healthz"
curl -fsS "$BASE/" | grep -q 'cronella' && echo "✓ página inicial" || fail "página inicial"
code=$(curl -s -o /dev/null -w '%{http_code}' "$BASE/actuator/health"); [ "$code" = 404 ] && echo "✓ actuator fechado (404)" || fail "actuator exposto ($code)"
curl -fsS -c /tmp/cronella-smoke.cookies "$BASE/api/v1/session" | grep -q '"demo":true' && echo "✓ sessão de demonstração" || fail "sessão"
curl -fsS -b /tmp/cronella-smoke.cookies "$BASE/api/v1/products" | grep -q '^\[' && echo "✓ API de produtos" || fail "produtos"
rm -f /tmp/cronella-smoke.cookies
if [[ "$BASE" == https://* ]]; then
  curl -sI "$BASE/" | grep -qi 'strict-transport-security' && echo "✓ HSTS" || fail "HSTS"
  echo | openssl s_client -connect "${DOMAIN}:443" -servername "$DOMAIN" 2>/dev/null | openssl x509 -noout -issuer -enddate
fi
echo "Smoke OK"
