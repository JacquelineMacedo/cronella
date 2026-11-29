#!/usr/bin/env bash
# Funções compartilhadas. Os scripts rodam a partir de qualquer pasta.
set -euo pipefail
INFRA_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$INFRA_DIR"
[ -f .env ] || { echo "Falta infra/.env (copie de .env.example)"; exit 1; }
set -a; . ./.env; set +a
dc() { docker compose -f "$INFRA_DIR/compose.yml" --env-file "$INFRA_DIR/.env" "$@"; }
log() { printf '\n\033[1;35m▸ %s\033[0m\n' "$*"; }
