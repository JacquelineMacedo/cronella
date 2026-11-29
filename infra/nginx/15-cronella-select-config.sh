#!/bin/sh
# Escolhe a configuração do Nginx antes do envsubst padrão da imagem (20-envsubst-on-templates.sh):
# com certificado do Let's Encrypt para $DOMAIN → HTTPS; sem certificado → só HTTP (primeira subida).
set -eu
mkdir -p /etc/nginx/templates
CERT="/etc/letsencrypt/live/${DOMAIN}/fullchain.pem"
if [ -f "$CERT" ]; then
  echo "cronella: certificado encontrado para ${DOMAIN}, usando HTTPS"
  cp /etc/nginx/cronella-templates/https.conf.template /etc/nginx/templates/default.conf.template
else
  echo "cronella: sem certificado para ${DOMAIN}, usando só HTTP"
  cp /etc/nginx/cronella-templates/http.conf.template /etc/nginx/templates/default.conf.template
fi
