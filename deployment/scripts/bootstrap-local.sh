#!/usr/bin/env sh
set -eu

ROOT_DIR="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT_DIR"

if [ ! -f .env ]; then
  cp .env.example .env
fi

npm ci
docker compose up -d --build
echo "INCORP local disponible en http://localhost:8080"
echo "API health: http://localhost:4000/health"
