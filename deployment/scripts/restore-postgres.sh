#!/usr/bin/env sh
set -eu

if [ -z "${DATABASE_URL:-}" ]; then
  echo "DATABASE_URL es obligatorio para restaurar backup." >&2
  exit 1
fi

if [ $# -ne 1 ]; then
  echo "Uso: ./deployment/scripts/restore-postgres.sh ./backups/archivo.dump" >&2
  exit 1
fi

pg_restore --clean --if-exists --no-owner --dbname="$DATABASE_URL" "$1"
echo "Backup restaurado desde: $1"
