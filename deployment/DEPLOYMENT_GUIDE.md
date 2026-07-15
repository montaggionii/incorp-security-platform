# INCORP Security Management Platform - Guia de despliegue

Esta guia prioriza la ruta mas simple: **Render Blueprint**. Con un solo archivo `render.yaml`, Render crea el servicio web, sirve el frontend React desde el backend NestJS, publica `/api`, configura HTTPS y aprovisiona PostgreSQL administrado.

Vercel y Railway quedan disponibles como alternativas avanzadas, pero no son necesarios para obtener una URL publica.

## 1. Ruta recomendada: Render Blueprint

Arquitectura:

```text
Usuario / Movil / Navegador
  -> HTTPS Render Web Service
  -> React SPA servida por NestJS
  -> /api en el mismo dominio
  -> PostgreSQL administrado de Render
```

Pasos:

1. Sube el proyecto a GitHub.
2. En Render, selecciona **New > Blueprint**.
3. Conecta el repositorio.
4. Confirma el archivo `render.yaml` de la raiz.
5. Render creara:
   - Servicio web `incorp-security-platform`.
   - Base PostgreSQL `incorp-security-postgres`.
   - Variables seguras para JWT.
   - `DATABASE_URL` desde la base PostgreSQL.
6. Espera el build.
7. Abre la URL publica HTTPS generada por Render.

Credenciales iniciales de desarrollo:

```text
Usuario: anthony.montaggioni@incorp.local
Contrasena temporal: Golazo2901.
```

En el primer inicio el sistema obliga a cambiar la contrasena, confirmar el perfil, configurar recuperacion simulada y aceptar politicas internas.

## 2. Archivos usados por Render

Archivos principales:

```text
render.yaml
apps/api/Dockerfile
.env.production.example
deployment/scripts/verify-production.sh
```

El `Dockerfile` de API compila ambos paquetes:

```text
npm run build -w apps/web
npm run build -w apps/api
```

Luego NestJS sirve:

```text
/api      -> API REST y tiempo real
/health   -> Health check
/         -> React SPA
```

## 3. Variables de entorno de produccion

Render Blueprint genera o inyecta las variables necesarias. El ejemplo completo esta en `.env.production.example`.

Variables clave:

```text
NODE_ENV=production
PORT=4000
API_PREFIX=api
JWT_SECRET=generado-por-render
JWT_REFRESH_SECRET=generado-por-render
ADMIN_EMAIL=anthony.montaggioni@incorp.local
ADMIN_PASSWORD_HASH=$2a$12$TQE/FFK19mVS/b0UpiIWLuaOkM6oxsoqnWtvE.OWlMzET0s8Kmj6i
DATABASE_URL=inyectado-desde-render-postgres
DATABASE_SSL=false
DATABASE_SYNCHRONIZE=true
FRONTEND_URL=https://incorp-security-platform.onrender.com
VITE_API_URL=/api
```

Para una produccion estricta, cambia `DATABASE_SYNCHRONIZE=false` despues del primer despliegue y conserva la base ya inicializada.

## 4. CI/CD

Workflows incluidos:

```text
.github/workflows/ci.yml
.github/workflows/deploy-render.yml
.github/workflows/deploy-production.yml
```

Recomendado:

- Render puede desplegar automaticamente cada push a `main` gracias a `autoDeployTrigger: commit`.
- Si prefieres disparar el despliegue desde GitHub Actions, crea un deploy hook en Render y guarda el secreto `RENDER_DEPLOY_HOOK_URL`.

`deploy-production.yml` queda como alternativa para Vercel/Railway si algun dia decides separar frontend y backend.

## 5. Verificacion despues del despliegue

Cuando Render muestre la URL publica:

```bash
export FRONTEND_URL="https://TU-SERVICIO.onrender.com"
export BACKEND_URL="https://TU-SERVICIO.onrender.com"
export ADMIN_EMAIL="anthony.montaggioni@incorp.local"
export ADMIN_PASSWORD="Golazo2901."
./deployment/scripts/verify-production.sh
```

El script valida:

- Frontend responde.
- Backend `/health` responde.
- Login del administrador funciona.

## 6. Docker local o VPS

Si quieres ejecutar todo en una maquina propia:

```bash
cp .env.example .env
docker compose up -d --build
npm run seed -w apps/api
```

Frontend local: `http://localhost:8080`  
API local: `http://localhost:4000/health`

Para publicar HTTPS en un VPS, coloca Nginx Proxy Manager, Caddy o Traefik delante de los servicios y configura certificados Let's Encrypt.

## 7. Backups

```bash
export DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/incorp_security?sslmode=require"
./deployment/scripts/backup-postgres.sh
```

Los backups se guardan en `./backups`.

## 8. Restaurar backup

```bash
export DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/incorp_security?sslmode=require"
./deployment/scripts/restore-postgres.sh ./backups/incorp-security-YYYYMMDD-HHMMSS.dump
```

## 9. Actualizaciones sin perder informacion

En Render:

```text
git push origin main
```

Render reconstruye el servicio. PostgreSQL se mantiene como recurso administrado separado, por lo que los datos no se pierden durante un redeploy.

En Docker/VPS:

```bash
./deployment/scripts/update-production.sh
```

No ejecutes `docker compose down -v` salvo que quieras borrar la base local.

## 10. Alternativas avanzadas

Tambien quedan configurados:

```text
vercel.json
railway.toml
railway.json
deployment/vercel.json
deployment/railway.json
deployment/frontend.env.example
deployment/backend.env.example
```

Usalos solo si quieres separar el frontend en Vercel y el backend en Railway. Para el objetivo actual, Render Blueprint es la ruta mas corta.

