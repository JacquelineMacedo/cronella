#!/usr/bin/env bash
# Restaura um backup gerado pelo backup.sh. Uso: ./infra/scripts/restore.sh infra/backups/AAAAMMDD-HHMMSS
source "$(dirname "$0")/_common.sh"
SRC="$(cd "${1:?informe a pasta do backup}" && pwd)"
[ -f "$SRC/db.dump" ] && [ -f "$SRC/uploads.tgz" ] || { echo "Backup incompleto em $SRC"; exit 1; }
read -r -p "Isto SUBSTITUI os dados atuais por $SRC. Digite RESTAURAR para continuar: " ok
[ "$ok" = "RESTAURAR" ] || { echo "Cancelado."; exit 1; }

dc stop api
dc exec -T db pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists < "$SRC/db.dump"
dc run --rm --no-deps --user 0 -v "$SRC":/backup --entrypoint sh api -c 'rm -rf /data/uploads/* && tar xzf /backup/uploads.tgz -C /data && chown -R cronella:cronella /data/uploads'
dc start api
echo "Restaurado de $SRC"
