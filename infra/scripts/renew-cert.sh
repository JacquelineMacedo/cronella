#!/usr/bin/env bash
# Renovação (agende no cron, ex.: 0 4 * * 1 /opt/cronella/infra/scripts/renew-cert.sh)
source "$(dirname "$0")/_common.sh"
dc run --rm certbot renew --webroot -w /var/www/certbot --quiet
dc exec -T web nginx -s reload
