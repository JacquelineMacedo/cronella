#!/usr/bin/env bash
# Backup do banco (pg_dump) + fotos (volume uploads) em infra/backups/AAAAMMDD-HHMMSS/.
# Mantém os últimos $KEEP backups (padrão 7). Copie a pasta para fora da VPS também.
source "$(dirname "$0")/_common.sh"
KEEP="${KEEP:-7}"
DEST="$INFRA_DIR/backups/$(date +%Y%m%d-%H%M%S)"
mkdir -p "$DEST"; chmod 700 "$INFRA_DIR/backups"

log "Dump do PostgreSQL"
dc exec -T db pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --format=custom > "$DEST/db.dump"

log "Fotos dos potes"
dc run --rm --no-deps --user 0 -v "$DEST":/backup --entrypoint sh api -c 'tar czf /backup/uploads.tgz -C /data uploads'

ls -lh "$DEST"
ls -1dt "$INFRA_DIR"/backups/*/ | tail -n +$((KEEP + 1)) | xargs -r rm -rf
echo "Backup em $DEST"
