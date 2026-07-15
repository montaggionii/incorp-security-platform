#!/usr/bin/env sh
set -eu

BACKUP_DIR="${BACKUP_DIR:-./backups}"
TIMESTAMP="$(date +%Y%m%d-%H%M%S)"
mkdir -p "$BACKUP_DIR"

if [ -z "${DATABASE_URL:-}" ]; then
  echo "DATABASE_URL es obligatorio para generar backup." >&2
  exit 1
fi

pg_dump "$DATABASE_URL" --format=custom --file="$BACKUP_DIR/incorp-security-$TIMESTAMP.dump"
echo "Backup creado: $BACKUP_DIR/incorp-security-$TIMESTAMP.dump"
