#!/usr/bin/env bash
# Emite o certificado Let's Encrypt (webroot) para $DOMAIN e reinicia o Nginx em modo HTTPS.
# Pré-requisitos: DNS do domínio apontando para esta VPS e portas 80/443 liberadas.
source "$(dirname "$0")/_common.sh"
[ "${DOMAIN:-localhost}" != "localhost" ] || { echo "Defina DOMAIN no .env"; exit 1; }
[ -n "${LETSENCRYPT_EMAIL:-}" ] || { echo "Defina LETSENCRYPT_EMAIL no .env"; exit 1; }

log "Garantindo Nginx no ar em HTTP para o desafio ACME"
dc up -d web

log "Solicitando certificado para $DOMAIN"
dc run --rm certbot certonly --webroot -w /var/www/certbot \
  -d "$DOMAIN" --email "$LETSENCRYPT_EMAIL" --agree-tos --no-eff-email --non-interactive ${CERTBOT_EXTRA:-}

log "Reiniciando Nginx (agora com HTTPS)"
dc restart web
sleep 3
"$INFRA_DIR/scripts/smoke.sh" "https://$DOMAIN"
