#!/usr/bin/env sh
set -eu

: "${FRONTEND_URL:?Define FRONTEND_URL, for example https://incorp-security.vercel.app}"
: "${BACKEND_URL:?Define BACKEND_URL, for example https://incorp-security-api.up.railway.app}"
: "${ADMIN_EMAIL:=anthony.montaggioni@incorp.local}"
: "${ADMIN_PASSWORD:=Golazo2901.}"

echo "Checking frontend: $FRONTEND_URL"
frontend_status="$(curl -s -o /dev/null -w "%{http_code}" "$FRONTEND_URL")"
if [ "$frontend_status" -lt 200 ] || [ "$frontend_status" -ge 400 ]; then
  echo "Frontend check failed with HTTP $frontend_status"
  exit 1
fi

echo "Checking backend health: $BACKEND_URL/health"
health_status="$(curl -s -o /dev/null -w "%{http_code}" "$BACKEND_URL/health")"
if [ "$health_status" -lt 200 ] || [ "$health_status" -ge 400 ]; then
  echo "Backend health check failed with HTTP $health_status"
  exit 1
fi

echo "Checking authentication endpoint"
login_status="$(curl -s -o /tmp/incorp-login-response.json -w "%{http_code}" \
  -X POST "$BACKEND_URL/api/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$ADMIN_EMAIL\",\"password\":\"$ADMIN_PASSWORD\"}")"

if [ "$login_status" -ne 200 ]; then
  echo "Login check failed with HTTP $login_status"
  cat /tmp/incorp-login-response.json
  exit 1
fi

echo "Production verification completed successfully."

