#!/usr/bin/env bash
# Deploy idempotente: atualiza o código, builda, sobe e espera tudo ficar saudável.
# Pode rodar quantas vezes quiser. Uso: ./infra/scripts/deploy.sh
source "$(dirname "$0")/_common.sh"

if [ -d "$INFRA_DIR/../.git" ]; then
  log "Atualizando código (git pull --ff-only)"
  git -C "$INFRA_DIR/.." pull --ff-only
fi

log "Build das imagens"
dc build --pull

log "Subindo containers"
dc up -d --remove-orphans

log "Aguardando healthchecks (até 3 min)"
for i in $(seq 1 36); do
  unhealthy=$(dc ps --format '{{.Service}} {{.Health}}' | grep -Ev ' healthy$' || true)
  [ -z "$unhealthy" ] && break
  sleep 5
done
dc ps
if [ -n "${unhealthy:-}" ]; then
  echo "Containers ainda não saudáveis:"; echo "$unhealthy"
  echo "Veja os logs com: docker compose -f infra/compose.yml logs --tail=100 api"
  exit 1
fi

log "Smoke test"
"$INFRA_DIR/scripts/smoke.sh"
