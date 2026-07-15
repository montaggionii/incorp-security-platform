# Produccion y CI/CD

La configuracion principal esta pensada para publicar toda la plataforma desde **Render Blueprint**:

- Un servicio web Docker para NestJS.
- React compilado y servido por NestJS desde el mismo dominio.
- API disponible en `/api`.
- PostgreSQL administrado creado por el mismo Blueprint.
- HTTPS publico automatico en el dominio `onrender.com`.
- Redeploy automatico por push a `main`.

## Estado actual

El proyecto queda listo para que solo conectes el repositorio a Render y confirmes el Blueprint. No necesitas Vercel, Railway ni un PostgreSQL externo para el camino recomendado.

Codex no puede crear una URL publica permanente sin acceso a tu cuenta real del proveedor. La URL permanente la genera Render cuando conectas el repositorio y aplica `render.yaml`.

## Arquitectura

```text
Usuario / Movil / Navegador
  -> HTTPS Render
  -> NestJS sirve React SPA
  -> NestJS API /api
  -> Render PostgreSQL
```

## Render Blueprint

Archivo principal:

```text
render.yaml
```

Recursos definidos:

```text
incorp-security-platform   Servicio web Docker
incorp-security-postgres   PostgreSQL administrado
```

Variables creadas o inyectadas por Render:

```text
NODE_ENV=production
PORT=4000
API_PREFIX=api
JWT_SECRET=generateValue
JWT_REFRESH_SECRET=generateValue
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
ADMIN_EMAIL=anthony.montaggioni@incorp.local
ADMIN_PASSWORD_HASH=$2a$12$TQE/FFK19mVS/b0UpiIWLuaOkM6oxsoqnWtvE.OWlMzET0s8Kmj6i
DATABASE_URL=fromDatabase.connectionString
DATABASE_SSL=false
DATABASE_SYNCHRONIZE=true
FRONTEND_URL=https://incorp-security-platform.onrender.com
```

## Workflows incluidos

### CI

Archivo:

```text
.github/workflows/ci.yml
```

Se ejecuta en `push` y `pull_request` contra `main`:

- Instala dependencias.
- Ejecuta lint de API y Web.
- Compila API.
- Compila Web.

### Deploy Render

Archivo:

```text
.github/workflows/deploy-render.yml
```

Se ejecuta en `push` a `main` o manualmente:

- Valida build de API y Web.
- Si existe `RENDER_DEPLOY_HOOK_URL`, dispara un deploy hook.
- Si no existe ese secreto, Render puede desplegar por su auto deploy del Blueprint.

Secreto opcional:

```text
RENDER_DEPLOY_HOOK_URL=https://api.render.com/deploy/...
```

### Deploy Production Legacy

Archivo:

```text
.github/workflows/deploy-production.yml
```

Es una alternativa avanzada para separar frontend en Vercel y backend en Railway. No es necesaria para el despliegue simple recomendado.

## Primera publicacion en menos de cinco minutos

1. Sube el repositorio a GitHub.
2. En Render, selecciona **New > Blueprint**.
3. Selecciona el repositorio.
4. Confirma `render.yaml`.
5. Espera a que Render construya el servicio.
6. Abre `https://incorp-security-platform.onrender.com` o la URL que Render genere.
7. Inicia sesion con:

```text
Usuario: anthony.montaggioni@incorp.local
Contrasena temporal: Golazo2901.
```

## Verificacion de produccion

Cuando tengas la URL real:

```bash
export FRONTEND_URL="https://TU-SERVICIO.onrender.com"
export BACKEND_URL="https://TU-SERVICIO.onrender.com"
export ADMIN_EMAIL="anthony.montaggioni@incorp.local"
export ADMIN_PASSWORD="Golazo2901."
./deployment/scripts/verify-production.sh
```

El script verifica:

- Frontend responde.
- Backend `/health` responde.
- Login del administrador funciona.

## Actualizaciones futuras

Despues de configurar Render Blueprint:

```bash
git add .
git commit -m "Update INCORP platform"
git push origin main
```

Render reconstruye y publica automaticamente. No debes ejecutar `npm run dev`, `npm start` ni `docker compose up` para usar produccion.

## Backups

Usa:

```bash
export DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/incorp_security?sslmode=require"
./deployment/scripts/backup-postgres.sh
```

Para restaurar:

```bash
export DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/incorp_security?sslmode=require"
./deployment/scripts/restore-postgres.sh ./backups/incorp-security-YYYYMMDD-HHMMSS.dump
```

## Dominio propio

Cuando compres un dominio:

1. Agrega `security.incorp.com` o `incorp-security.com` al servicio web en Render.
2. Configura los DNS segun las instrucciones de Render.
3. Actualiza `FRONTEND_URL` con el dominio final.

