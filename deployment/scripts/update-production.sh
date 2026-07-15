#!/usr/bin/env sh
set -eu

ROOT_DIR="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT_DIR"

git pull --ff-only
npm ci
npm run build
docker compose up -d --build
echo "Actualizacion completada sin eliminar datos persistidos."
