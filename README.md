# INCORP Security Management Platform

Dashboard enterprise de capacitacion para **INCORP - Servicios de Seguridad**, una empresa ficticia de vigilancia privada en Republica Dominicana.

El sistema esta orientado al rol de **Anthony Montaggioni, Tecnico Junior de Ciberseguridad**. Permite practicar revision de accesos, monitoreo de usuarios, lectura de logs, gestion basica de incidentes, validacion de permisos y generacion de reportes sin incluir capacidades ofensivas.

## Stack

- Frontend: React, TypeScript, Vite, Tailwind CSS, Recharts, lucide-react.
- Backend: Node.js, NestJS, TypeORM, JWT, guards de permisos, Swagger.
- Base de datos: PostgreSQL 16.
- Seguridad: Helmet, CORS controlado, rate limiting, validaciones DTO, JWT, refresh token, permisos por endpoint y consultas parametrizadas mediante ORM.

## Modulos

- Dashboard principal con usuarios activos, conectados, bloqueados, alertas, incidentes, dispositivos, graficas, mapa de calor y actividad por hora.
- Usuarios con busqueda, filtros, paginacion conceptual, estado, niveles de acceso, sesiones, dispositivos y acciones de bloqueo.
- Accesos fisicos por edificio, puerta, zona, IP, navegador, sistema operativo, ubicacion y resultado.
- Logs de auditoria: login exitoso, login fallido, cambios de permisos, bloqueo, desbloqueo, intentos repetidos y cierre de sesion.
- Alertas simuladas con prioridad baja, media, alta y critica.
- Incidentes tipo ticket con estado, prioridad, asignacion, comentarios y seguimiento.
- Reportes exportables desde el frontend como CSV y vista imprimible/PDF.
- Dispositivos registrados con estado operativo.
- Configuracion persistida en base de datos.
- Perfil de Anthony con permisos limitados.

Todas las pantallas operativas consumen la API y persisten cambios en PostgreSQL. La interfaz no usa datos mock como fuente de verdad.

## Identidad visual

La aplicacion usa el archivo oficial `LOOG.jpeg` como fuente de branding, copiado sin redisenar en:

- `apps/web/public/brand/incorp-logo.jpeg`
- `apps/web/public/brand/incorp-logo.png`
- `apps/web/public/brand/incorp-logo.svg`

Versiones generadas:

- Favicon 16x16 y 32x32.
- Apple Touch Icon 180x180.
- Android/PWA 192x192 y 512x512.
- Iconos internos 64x64, 128x128 y 256x256.

Guia de estilo aplicada:

- Azul marino profundo: `#09004F`.
- Azul marino secundario: `#12006D`.
- Dorado principal: `#D7B648`.
- Dorado claro: `#F3D36B`.
- Panel oscuro: `#111521`.
- Blanco para fondos secundarios y contraste.

## Estructura

```text
inrp-security-platform/
  apps/
    api/   # NestJS API
    web/   # React dashboard
  infra/
    postgres/init.sql
  deployment/
    DEPLOYMENT_GUIDE.md
    scripts/
  docker-compose.yml
  .env.example
```

## Instalacion

```bash
cd inrp-security-platform
cp .env.example .env
npm install
docker compose up -d postgres
npm run seed
npm run dev
```

Si no usas Docker, crea una base PostgreSQL con los valores de `.env` y ejecuta `npm run seed` antes de iniciar la aplicacion.

### Modo local sin PostgreSQL ni Docker

Esta maquina puede levantar la aplicacion sin PostgreSQL ni Docker usando una API local en memoria. Este modo esta pensado para desarrollo, pruebas visuales y entrenamiento rapido; los datos se regeneran al reiniciar el proceso.

```bash
npm run dev:local
```

Tambien puedes levantar cada servicio por separado:

```bash
npm run dev:api:local
npm run dev:web
```

En este modo:

- La API queda disponible en `http://localhost:4000`.
- El frontend queda disponible en `http://localhost:5173`.
- El login funciona con las credenciales de Anthony.
- Se generan empleados, accesos, logs, alertas, incidentes, dispositivos y actividad SOC ficticia en memoria.
- La ruta de produccion sigue siendo NestJS + PostgreSQL con las variables de entorno documentadas.

URLs:

- Frontend: `http://localhost:5173`
- API: `http://localhost:4000/api`
- Health check: `http://localhost:4000/health`
- Swagger: `http://localhost:4000/api/docs`

## Credenciales de entrenamiento

```text
Email: anthony.montaggioni@incorp.local
Password: Golazo2901.
Rol: Tecnico Junior de Ciberseguridad
```

Estas credenciales son solo para desarrollo. En el primer inicio el sistema obliga a cambiar la contrasena, confirmar el perfil, configurar recuperacion simulada y aceptar politicas internas.

Permisos incluidos:

- Lectura de logs.
- Visualizacion de usuarios, accesos, alertas, dispositivos y configuracion.
- Gestion basica de usuarios.
- Generacion de reportes.
- Creacion y actualizacion de incidencias.
- Cierre, escalamiento y comentario de casos.

Restricciones:

- No puede eliminar datos criticos.
- No puede modificar configuraciones globales.
- No puede crear super administradores.
- No puede eliminar registros de auditoria.

## Seed de datos

El comando `npm run seed` crea:

- 271 empleados ficticios con fotografias, cargos, departamentos, niveles de acceso, permisos, sesiones y dispositivos.
- 10 000 eventos de acceso distribuidos en 20 edificios.
- 15 000 logs de auditoria.
- 400 alertas de seguridad.
- 800 tickets de incidentes.
- 150 dispositivos, incluyendo camaras IP, servidores, estaciones CCTV y terminales.
- Configuraciones iniciales del sistema.

## Funcionalidad CRUD

Los modulos de Usuarios, Accesos, Logs, Alertas, Incidentes, Dispositivos y Configuracion incluyen:

- Crear registros.
- Editar registros.
- Eliminar registros solo cuando el permiso del rol lo permite.
- Busqueda en tiempo real.
- Filtros por campos relevantes.
- Paginacion.
- Ordenacion de tablas.
- Mensajes de exito y error.
- Validacion frontend y backend.
- Exportacion CSV de la pagina consultada.

## Produccion y despliegue

La carpeta `deployment/` contiene:

- `DEPLOYMENT_GUIDE.md`: guia paso a paso para publicar todo desde Render Blueprint con una sola URL HTTPS.
- `PRODUCTION_CICD.md`: guia de despliegue permanente con Render, GitHub Actions opcional, PostgreSQL administrado, backups y restauracion.
- `frontend.env.example` y `backend.env.example`.
- `render.yaml` como ruta recomendada, mas `vercel.json`, `railway.json` y `railway.toml` como alternativas avanzadas.
- `docker-compose.production.yml`.
- Scripts para bootstrap local, seed, backup, restore, verificacion y actualizacion.

Arquitectura recomendada para una URL publica permanente con el menor numero de pasos:

```text
Render HTTPS Web Service
  -> NestJS API /api
  -> React SPA servida desde el mismo dominio
  -> Render PostgreSQL administrado
```

CI/CD incluido:

- `.github/workflows/ci.yml`: lint y build en cada push o pull request contra `main`.
- `.github/workflows/deploy-render.yml`: validacion de build y disparo opcional del deploy hook de Render.
- `.github/workflows/deploy-production.yml`: alternativa avanzada para Railway y Vercel cuando existan los secretos necesarios.

Ruta mas simple en produccion:

```text
1. Subir este repositorio a GitHub.
2. En Render, crear un Blueprint desde el repositorio.
3. Confirmar el archivo render.yaml.
4. Render crea el servicio web y PostgreSQL.
5. Abrir la URL HTTPS generada por Render.
```

Verificacion post-despliegue:

```bash
export FRONTEND_URL="https://incorp-security-platform.onrender.com"
export BACKEND_URL="https://incorp-security-platform.onrender.com"
export ADMIN_EMAIL="anthony.montaggioni@incorp.local"
export ADMIN_PASSWORD="Golazo2901."
./deployment/scripts/verify-production.sh
```

Comando rapido con Docker:

```bash
cp .env.example .env
docker compose up -d --build
npm run seed -w apps/api
```

Frontend Docker: `http://localhost:8080`  
Backend Docker: `http://localhost:4000/health`

## Experiencia de usuario

La interfaz incluye:

- Skeleton loaders y spinners durante cargas y acciones.
- Toast notifications para exito, error e informacion.
- Modales accesibles con cierre por `Esc`.
- Confirmaciones antes de eliminar.
- Breadcrumbs en el header.
- Buscador global con atajo `/`.
- Atajos de teclado: `g d`, `g u`, `g a`, `g i`, `g r` y `?`.
- Menu contextual por fila con clic derecho.
- Sistema de favoritos persistido en `localStorage`.
- Historial de navegacion persistido.
- Tema claro/oscuro persistido.
- Preferencias de usuario: modo compacto, reducir movimiento y mantenimiento.
- Estados vacios disenados.
- Paginas internas 403, 404, 500 y mantenimiento.
- Estados de foco visibles y mejoras WCAG AA.

## Simulador

El backend ejecuta un simulador cada 20 segundos con `@nestjs/schedule`. Genera accesos, logs y alertas nuevas para que el centro de monitoreo tenga actividad continua. El frontend tambien incluye simulacion local cada 12 segundos, por lo que el dashboard se ve vivo incluso antes de conectar contra la API.

## INCORP Cybersecurity Training Laboratory

El modulo `Laboratorio` implementa la Parte 5 del mega prompt como entorno de entrenamiento defensivo completamente ficticio.

Incluye:

- Jornadas nuevas generadas desde la interfaz.
- Motor de escenarios simulados: accesos fuera de horario, permisos inconsistentes, cambios de dispositivo, tarjetas caducadas y sesiones anormales.
- Misiones diarias con dificultad, progreso, vencimiento y XP.
- Objetivos diarios y semanales.
- Perfil profesional del analista con nivel, experiencia, precision, racha, horas simuladas y especializacion.
- Academia INCORP con capsulas educativas defensivas.
- Tutor interno que entrega orientacion sin resolver investigaciones.
- Logros, campanas, modo historia e informes de rendimiento.
- Acciones reales contra API: completar misiones, iniciar/cerrar escenarios, completar lecciones, generar jornadas y consultar el tutor.

En modo local sin PostgreSQL, estos datos se guardan en memoria durante la sesion de la API. En produccion deben persistirse en PostgreSQL mediante los modulos NestJS correspondientes.

## Variables de entorno

Consulta `.env.example` para:

- `JWT_SECRET`
- `JWT_REFRESH_SECRET`
- `DATABASE_HOST`
- `DATABASE_PORT`
- `DATABASE_USER`
- `DATABASE_PASSWORD`
- `DATABASE_NAME`
- `FRONTEND_URL`
- `VITE_API_URL`

## Seguridad aplicada

- DTOs con `class-validator`.
- `ValidationPipe` global con whitelist.
- Guards JWT y guard de permisos.
- TypeORM para evitar concatenacion manual de SQL.
- Helmet.
- Rate limiting con `@nestjs/throttler`.
- CORS limitado al frontend configurado.
- Separacion de permisos para evitar acciones destructivas desde el rol junior.

## Scripts

```bash
npm run dev        # API y Web
npm run dev:api    # Solo NestJS
npm run dev:web    # Solo Vite
npm run build      # Compila API y Web
npm run seed       # Regenera datos de entrenamiento
```

## Notas de entrenamiento

Esta plataforma esta pensada para practica defensiva y operativa: revisar logs, validar accesos, identificar comportamientos anomalos, documentar tickets y preparar reportes. No contiene herramientas de explotacion, payloads ofensivos ni funcionalidades de intrusiones.
