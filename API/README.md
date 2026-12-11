# API REST híbrida E-Commerce (PostgreSQL + MongoDB)

API para la práctica de la **Unidad 3** de la asignatura *Bases de Datos en la Nube* (UTXJ). Implementa autenticación JWT, siete roles funcionales, CRUD sobre el modelo relacional de 26 tablas, CRUD sobre cuatro colecciones MongoDB y endpoints híbridos para pedidos, seguimiento, reseñas y bitácoras.

- **Stack:** Node.js 20, Express 4, `pg`, driver oficial `mongodb`, `zod`, `bcryptjs`, `jsonwebtoken`, Swagger UI.
- **Prefijo versionado:** `/api/v1`.
- **Documentación interactiva:** `GET /docs` (Swagger UI con Bearer JWT) y `GET /openapi.json`.
- **Salud:** `GET /health` (también `GET /api/v1/health`). Responde `200` con `status: "ok"` o `"degraded"` sin exponer secretos.

## Arquitectura híbrida

| Motor | Datos |
|---|---|
| PostgreSQL | usuarios y personas, roles, productos, categorías, vendedores, carritos, pedidos, pagos, reembolsos, envíos, devoluciones, cancelaciones, métodos de pago, lista de deseos y bitácora SQL |
| MongoDB | `col_users_adress` (domicilios), `col_products_reviews` (reseñas), `col_shipment_tracking` (seguimiento por pedido) y `col_logs` (bitácora de API) |

Los domicilios viven en Mongo; la API mantiene un espejo en `tb_user_addresses` para que `tb_shipments` conserve su llave foránea numérica. Al crear un domicilio, la respuesta incluye `address_id` (igual a `sql_address_id`), que es el valor que debe enviarse como `address_id` al crear un pedido.

## Requisitos

- Node.js 20 o superior y npm.
- Docker Desktop (recomendado) o instancias locales de PostgreSQL 16 y MongoDB 7.
- `npm` en PowerShell se invoca como `npm.cmd`.

## Inicio rápido con Docker

```powershell
cd C:\ruta\al\proyecto\API
Copy-Item .env.example .env
# Edita .env: cambia JWT_SECRET y POSTGRES_PASSWORD
docker compose up --build
```

Servicios publicados:

| Servicio | URL local |
|---|---|
| API | http://localhost:4000 |
| Swagger | http://localhost:4000/docs |
| OpenAPI JSON | http://localhost:4000/openapi.json |
| Salud | http://localhost:4000/health |
| PostgreSQL | localhost:5432 |
| MongoDB | localhost:27017 |

Los archivos de `sql/` se ejecutan una sola vez, en orden alfabético, cuando se crea el volumen de PostgreSQL. Para reiniciar la base desde cero:

```powershell
docker compose down -v
docker compose up --build
```

## Stack completo con el manual de la Unidad 2

El manual aporta PostgreSQL, pgAdmin, MongoDB, Mongo Express y GraphQL. Para
levantar ese stack completo junto con la API, usa el compose opcional
`docker-compose.stack.yml` (mismos puertos que el manual):

```powershell
Copy-Item .env.stack.example .env.stack
# Edita .env.stack: POSTGRES_PASSWORD, MONGO_INITDB_ROOT_PASSWORD,
# JWT_SECRET y SEED_PASSWORD.
docker compose --env-file .env.stack -f docker-compose.stack.yml up -d --build
```

| Servicio | URL local |
|---|---|
| API + Swagger | http://localhost:40462 y http://localhost:40462/docs |
| PostgreSQL | localhost:40456 |
| pgAdmin | http://localhost:40458 |
| MongoDB | localhost:40459 |
| Mongo Express | http://localhost:40460 |
| GraphQL mejorado | http://localhost:40461/graphql |

No mezcles este compose con `docker-compose.yml` sobre los mismos puertos.

## Despliegue en el VPS existente

La API se integra al stack de las Unidades 1 y 2 sin crear bases nuevas. El
compose `docker-compose.vps.yml` levanta la API y se conecta a PostgreSQL
(`40456`) y MongoDB (`40459`) ya publicados. El GraphQL mejorado de la Unidad 3
es opcional (perfil `graphql`) y se publica en `40463` para no reemplazar el
GraphQL heredado de `40461`.

```bash
cp .env.vps.example .env.vps
nano .env.vps                 # secretos, credenciales y dominio
ENV_FILE=.env.vps npm run check:connections
docker compose --env-file .env.vps -f docker-compose.vps.yml config --quiet
docker compose --env-file .env.vps -f docker-compose.vps.yml up -d --build
# Opcional: API + GraphQL mejorado en 40463
docker compose --env-file .env.vps -f docker-compose.vps.yml --profile graphql up -d --build
npm run check:remote
```

- Puerto propuesto: `40462` (`API_HOST_PORT`), detrás de Caddy/Nginx con HTTPS.
- `scripts/check-connections.js` verifica tablas, migraciones, colecciones, vistas e índices.
- `npm run check:remote` comprueba puertos, DNS, pgAdmin, Mongo Express, GraphQL y API sin credenciales.
- Guía completa, firewall, proxy inverso, persistencia y reversión: [docs/despliegue-vps.md](docs/despliegue-vps.md).
- Manifiestos listos: `deploy/Caddyfile` y `deploy/nginx-api.conf` (ambos enrutan `/graphql` al `40463`).

> Estado observado el 10/12/2026: `40456`, `40458`, `40459`, `40460` y `40461`
> están abiertos; `80`, `443` y `40462` cerrados; `api.proyectos-integradores-7b-itiid.tech`
> aún no tiene registro DNS. El GraphQL de `40461` usa el esquema clásico de la
> Unidad 2 (sin `offset` y con `user_id` manual), por eso las pruebas usan el
> servicio mejorado de `40463`.

> Validación externa el 10/12/2026: la API se expuso por HTTPS público (túnel temporal),
> Swagger respondió `200` y se ejecutaron `test:api` **72 PASS**, `test:load` **17 PASS** y
> `test:graphql` **10 PASS**, sin fallos ni omisiones, contra las bases reales del VPS
> (`40456` y `40459`, base Mongo dedicada `ecommerce_hybrid_nosql`). La evidencia está en
> `tests/results/` y el resumen en `docs/evidencia.md`. Falta publicar el contenedor en el
> puerto `40462` y el dominio definitivo con DNS/SSH.

## Cumplimiento de la rúbrica y entregables

El contraste criterio por criterio está en [docs/rubrica.md](docs/rubrica.md); el
reporte con evidencias está en [docs/informe/Reporte_Unidad3_Equipo.html](docs/informe/Reporte_Unidad3_Equipo.html)
(PDF en la misma carpeta) y el resumen de pruebas en [docs/evidencia.md](docs/evidencia.md).

| # | Criterio | Estado | Dónde verlo |
|---|---|---|---|
| 01 | Stack del VPS conservado + API en Docker Compose | Listo para desplegar | `docker-compose.vps.yml`, `deploy/vps-bootstrap.sh` |
| 02 | Swagger en línea por HTTPS | Bloqueado por DNS/firewall | `deploy/Caddyfile`, `deploy/nginx-api.conf` |
| 03 | Modelo, Schemas y diccionarios | Cumplido | `docs/modelo.md` (25→26 tablas, colecciones), `docs/archify/`, `docs/cobertura.md` |
| 04 | JWT propio y siete roles | Cumplido | `src/middleware/auth.js`, `docs/roles.md` |
| 05 | CRUD, vistas e integración híbrida | Cumplido | 72 casos `test:api` |
| 06 | Simulación masiva | Cumplido | 17 casos `test:load` |
| 07 | Auditoría correlacionada | Cumplido | `src/services/auditService.js`, casos LOG |
| 08 | GraphQL conservado y protegido | Cumplido | 10 casos `test:graphql` |
| 09 | Reporte, Archify, OpenAPI y scripts | Cumplido en el repositorio | `docs/`, `docs/openapi.json`, `tests/` |

Comandos de verificación y regeneración:

```powershell
npm.cmd run check          # sintaxis de todo el proyecto
npm.cmd run openapi:vps    # docs/openapi.json con el servidor publicado
npm.cmd run archify        # docs/archify/*.svg y *.html
npm.cmd run evidence       # docs/evidencia.md desde tests/results/
npm.cmd run report         # PDF del reporte y de los diagramas
```

> Lo único que no depende de este repositorio es la publicación en
> `api.proyectos-integradores-7b-itiid.tech`: hace falta crear el registro DNS
> `api`, abrir `80/443` y autorizar el acceso SSH (o ejecutar el bootstrap desde
> el terminal de hPanel). Los pasos exactos están en
> [docs/despliegue-vps.md](docs/despliegue-vps.md) y en la §4 de
> [docs/rubrica.md](docs/rubrica.md).

## Instalación local (sin Docker)

1. Crea la base y el usuario en PostgreSQL, o ajusta `DATABASE_URL`/`POSTGRES_*` en `.env`.
2. Aplica el esquema y las migraciones en orden:

```powershell
npm.cmd install
npm.cmd run db:migrate
```

`db:migrate` ejecuta todos los archivos `sql/*.sql` en orden alfabético (`00_schema_postgresql.sql` a `05_graphql_reader.sql`). También puedes aplicar archivos concretos:

```powershell
node scripts/run-sql.js sql/00_schema_postgresql.sql sql/01_api_migration.sql
```

3. Crea las cuentas de demostración (una por rol):

```powershell
$env:SEED_PASSWORD = "UnaClaveSegura123!"
npm.cmd run seed:users
```

4. Arranca la API:

```powershell
npm.cmd run dev      # recarga automática
npm.cmd start        # modo normal
```

La API arranca aunque PostgreSQL o MongoDB no estén disponibles; `/health` lo reporta como `degraded`.

## Variables de entorno

Todas las variables están documentadas en `.env.example`. Las críticas son:

| Variable | Uso |
|---|---|
| `JWT_SECRET` | Firma de tokens. Obligatoria en producción, mínimo 32 caracteres. |
| `POSTGRES_HOST`, `POSTGRES_PORT`, `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` | Conexión PostgreSQL. `DATABASE_URL` tiene prioridad si se define. |
| `POSTGRES_SCHEMA` | Esquema de las tablas (`ecommerce` por defecto). |
| `MONGO_URI`, `MONGO_DB_NAME` | Conexión MongoDB y base de datos. |
| `CORS_ORIGIN` | Origen permitido o lista separada por comas; `*` en desarrollo. |
| `SWAGGER_ENABLED` | Habilita `/docs` y `/openapi.json`. |
| `AUDIT_ENABLED`, `AUDIT_LOG_READS` | Controlan la bitácora de la API. |

## Autenticación

1. `POST /api/v1/auth/register` crea una cuenta con rol **`common`** forzado.
2. `POST /api/v1/auth/login` devuelve `{ data: { token, user } }`.
3. Envía el token en cada petición protegida:

```http
Authorization: Bearer <token>
```

Ejemplo:

```powershell
$body = @{ identifier = "admin@demo.mx"; password = "Demo1234!" } | ConvertTo-Json
$login = Invoke-RestMethod -Method Post -Uri http://localhost:4000/api/v1/auth/login `
  -ContentType "application/json" -Body $body
$headers = @{ Authorization = "Bearer $($login.data.token)" }
Invoke-RestMethod -Uri http://localhost:4000/api/v1/auth/me -Headers $headers
```

## Endpoints principales

La especificación completa, con cuerpos, respuestas y ejemplos, está en `/docs`.

### Autenticación y usuarios

| Método | Ruta | Acceso |
|---|---|---|
| POST | `/auth/register` | Público |
| POST | `/auth/login` | Público (rate limit) |
| GET | `/auth/me` | Autenticado |
| POST | `/auth/logout` | Autenticado |
| GET | `/users` | superadmin, admin, support |
| POST | `/users` | superadmin, admin |
| GET | `/users/:id`, `/users/:id/profile` | Propietario o staff |
| PATCH | `/users/:id` | Propietario o admin/superadmin |
| DELETE | `/users/:id` | superadmin, admin |
| GET/POST | `/users/:uid/addresses` | Propietario o staff (Mongo + espejo SQL) |
| GET/PATCH/DELETE | `/users/:uid/addresses/:id` | Propietario o staff |

### Catálogo

| Método | Ruta | Acceso |
|---|---|---|
| GET | `/products`, `/products/:id`, `/products/:id/detail` | Público |
| POST/PATCH/DELETE | `/products`, `/products/:id` | seller (propios), admin, superadmin, support |
| GET/POST/DELETE | `/products/:id/sellers`, `/products/:id/sellers/:userId` | Lectura pública; escritura seller/admin/support |
| GET | `/categories`, `/categories/:id` | Público |
| POST/PATCH/DELETE | `/categories`, `/categories/:id` | admin, superadmin, support |
| GET/POST/PATCH/DELETE | `/products/:pid/reviews`, `/products/:pid/reviews/:id` | Lectura pública; escritura autenticado/moderador |

### Pedidos, carrito y pagos

| Método | Ruta | Acceso |
|---|---|---|
| GET/POST | `/orders` | Autenticado; el listado se filtra por comprador/vendedor |
| GET | `/orders/:id`, `/orders/:id/detail` | Comprador, vendedor o staff |
| PATCH | `/orders/:id/status` | Transiciones permitidas por rol |
| POST | `/orders/:id/payments` | Comprador del pedido o staff |
| GET/POST/PATCH/DELETE | `/orders/:oid/tracking` | Lectura del pedido; escritura staff/vendedor |
| GET/POST/PATCH/DELETE | `/cart`, `/cart/items`, `/cart/checkout` | Autenticado |
| GET/POST | `/payments` | Autenticado con alcance por pedido |
| GET/PATCH | `/payments/:id` | Comprador, vendedor o staff |
| GET | `/payments/:id/transactions`, `/payments/refunds` | Autenticado con alcance |
| POST | `/payments/:id/refunds` | superadmin, admin, support |

### Posventa

| Método | Ruta | Acceso |
|---|---|---|
| GET/POST/PATCH/DELETE | `/shipments`, `/shipments/:id` | Vendedor del pedido o staff |
| GET/POST/PATCH/DELETE | `/returns`, `/returns/:id` | Comprador crea; vendedor/staff resuelve |
| GET/POST/PATCH/DELETE | `/cancellations`, `/cancellations/:id` | Comprador crea; staff resuelve |
| GET/POST/DELETE | `/wishlist`, `/wishlist/:productId` | Propietario |
| GET/POST/PATCH/DELETE | `/payment-methods`, `/payment-methods/:id` | Propietario o staff |

### Catálogos y bitácoras

| Método | Ruta | Acceso |
|---|---|---|
| GET | `/catalogs/roles`, `/catalogs/statuses` | Público |
| GET | `/catalogs/payment-method-types`, `/catalogs/payment-method-types/:id` | Público |
| POST/PATCH/DELETE | `/catalogs/payment-method-types`, `/:id` | superadmin, admin, support |
| GET | `/logs`, `/logs/sql`, `/logs/nosql`, `/logs/statistics`, `/logs/requests/:requestId` | superadmin, admin, support |

### Simulación masiva (solo superadmin)

| Método | Ruta | Acceso |
|---|---|---|
| POST | `/simulation/users` | superadmin |
| POST | `/simulation/products` | superadmin |
| POST | `/simulation/orders` | superadmin |
| POST | `/simulation/addresses`, `/simulation/reviews`, `/simulation/shipment-tracking` | superadmin |
| POST | `/simulation/full` | superadmin |
| GET | `/simulation/jobs/:id`, `/simulation/statistics` | superadmin |

## Roles

Los siete roles de la guía son `superadmin`, `admin`, `seller`, `buyer`, `support`, `common` y `not_registered`. El rol `not_registered` representa al visitante anónimo y no se almacena en `db_users`. La matriz detallada está en [docs/roles.md](docs/roles.md).

## Comportamiento híbrido importante

- **Pedido:** se confirma en PostgreSQL dentro de una transacción (descuenta stock) y luego se crea el documento de seguimiento en `col_shipment_tracking`. Si Mongo falla, se responde `202` con `tracking_pending: true`; el pedido SQL no se pierde.
- **Idempotencia:** `POST /orders` acepta `Idempotency-Key`. Si la columna de migración existe, la clave evita pedidos duplicados.
- **Reseñas:** una reseña activa u oculta por usuario/producto; la compra verificada se calcula contra pedidos `Delivered`.
- **Seguimiento:** un documento activo por pedido, con `events[]`, `current_status` y `status` (`active`/`inactive`).
- **Auditoría:** la API registra en `tb_logs` y `col_logs` con `request_id`, actor, rol, endpoint, resultado y duración. Los triggers de `03_audit_triggers.sql` auditan solo escrituras externas (por ejemplo, `psql`), no las de la API.
- **Domicilios:** Mongo es la fuente de verdad; el espejo SQL se actualiza en la misma operación y se compensa si falla.

## Simulación masiva

Genera datos sintéticos coherentes sin Faker, con PRNG determinista por `seed`.
Solo `superadmin`; cada ejecución devuelve `job_id`, conteos, duración y errores,
y deja evidencia en `tb_logs`/`col_logs`.

```http
POST /api/v1/simulation/full
Authorization: Bearer <JWT superadmin>
Content-Type: application/json

{
  "users": 20,
  "products": 20,
  "orders": 20,
  "addresses": 20,
  "reviews": 20,
  "tracking": 20,
  "seed": 2026,
  "batch_size": 10
}
```

- Límites: `SIMULATION_MAX_COUNT`, `SIMULATION_MAX_BATCH`, `SIMULATION_JOB_RETENTION`.
- Consulta posterior: `GET /simulation/jobs/{job_id}` y `GET /simulation/statistics`.
- `statistics` reporta conteos SQL/NoSQL y `invalid_references` (documentos huérfanos).
- Endpoints por etapa: `/users`, `/products`, `/orders`, `/addresses`, `/reviews`, `/shipment-tracking`.

## MongoDB y GraphQL conservados

- `mongodb/` contiene scripts reproducibles: usuarios y roles, validadores JSON Schema, seed opcional, índices, cinco vistas, pruebas CRUD y verificación. Ver [mongodb/README.md](mongodb/README.md).
- `graphql/` conserva `getReviewsByProduct` y `addReview` con Apollo Server 4. La mutación valida el JWT de la API, deriva `user_id` del claim `sub`, valida producto/usuario en PostgreSQL y audita en `col_logs`. Ver [graphql/README.md](graphql/README.md).
- Las cinco vistas MongoDB son `vw_domicilios_por_usuario`, `vw_resenas_por_producto`, `vw_seguimiento_actual`, `vw_bitacora_por_rol` y `vw_actividad_diaria`.

## Pruebas

| Comando | Cobertura | Evidencia |
|---|---|---|
| `npm run test:api` | Salud, Swagger, siete roles, autorización, CRUD SQL/NoSQL, integración, bitácoras y simulación. | `tests/results/api-*.json` |
| `npm run test:load` | Simulación por etapas, determinismo, crecimiento y referencias huérfanas. | `tests/results/simulation-*.json` |
| `npm run test:graphql` | Query, mutación denegada/autorizada y lectura cruzada REST/GraphQL. | `tests/results/graphql-*.json` |
| `npm run check:connections` | Preflight de PostgreSQL/MongoDB del VPS. | Consola |
| `npm run check:remote` | Puertos, DNS, pgAdmin, Mongo Express, GraphQL y API sin credenciales. | `tests/results/remote-*.json` |

Los casos `AU/SQL/NS/INT/GQL/SIM/LOG/VAL/VPS` están en [tests/cases.md](tests/cases.md) y las instrucciones en [tests/README.md](tests/README.md).

## Estructura del proyecto

```text
API/
├── docker-compose.yml            # local: API + PostgreSQL + MongoDB
├── docker-compose.stack.yml      # stack completo del manual (40456-40462)
├── docker-compose.vps.yml        # VPS: API + GraphQL opcional (perfil graphql)
├── Dockerfile
├── .env.example
├── .env.stack.example            # stack completo local
├── .env.vps.example              # VPS (API y GraphQL mejorado)
├── package.json
├── deploy/
│   ├── Caddyfile                 # HTTPS con Caddy (API + /graphql)
│   └── nginx-api.conf            # alternativa Nginx + Certbot
├── scripts/                      # sintaxis, OpenAPI, seed, SQL, conexiones, remoto
├── sql/
│   ├── 00_schema_postgresql.sql
│   ├── 01_api_migration.sql
│   ├── 02_db_roles.sql
│   ├── 03_audit_triggers.sql
│   ├── 04_views.sql
│   └── 05_graphql_reader.sql
├── mongodb/                      # scripts de la Unidad 2 + 5 vistas
│   ├── 01_users_roles.js
│   ├── 02_collections_schemas.js
│   ├── 03_seed_data.js
│   ├── 04_indexes.js
│   ├── 05_views.js
│   ├── 06_tests_crud.js
│   └── 07_verify.js
├── graphql/                      # Apollo Server mejorado (JWT + offset)
│   ├── src/index.js
│   ├── Dockerfile
│   └── .env.example
├── tests/
│   ├── run-api-tests.js
│   ├── run-simulation.js
│   ├── run-graphql-tests.js
│   ├── cases.md
│   └── results/                  # evidencia JSON
├── docs/
│   ├── cobertura.md              # 26 tablas -> endpoints
│   ├── despliegue-vps.md         # VPS, proxy, firewall, persistencia
│   └── roles.md                  # matriz de permisos
└── src/
    ├── app.js, server.js
    ├── config/                   # entorno y roles
    ├── db/                       # PostgreSQL, Mongo, repositorio y esquemas
    ├── docs/openapi.js
    ├── lib/                      # errores, validación, auditoría, acceso
    ├── middleware/               # contexto, JWT, errores
    ├── routes/                   # routers por recurso
    └── services/                 # lógica de negocio
```

## Scripts

| Comando | Descripción |
|---|---|
| `npm run db:migrate` | Aplica todos los `sql/*.sql` en orden alfabético. |
| `npm run seed:users` | Crea/actualiza una cuenta por rol. |
| `npm run check` | Valida sintaxis de todos los `.js` y `.json`. |
| `npm run check:connections` | Preflight de PostgreSQL y MongoDB. |
| `npm run check:remote` | Verificación remota del VPS sin credenciales. |
| `npm run openapi` | Exporta `openapi.json` a la raíz. |
| `npm run test:api` | Pruebas de aceptación de la API. |
| `npm run test:load` | Prueba de simulación y carga. |
| `npm run test:graphql` | Pruebas del servicio GraphQL. |
| `npm start` / `npm run dev` | Arranca la API. |

## Seguridad y buenas prácticas

- Nunca se devuelven hashes, tokens almacenados ni stack traces; los errores usan un formato uniforme `{ error: { code, message, details? } }`.
- Consultas SQL siempre parametrizadas; los identificadores se validan contra el registro de tablas.
- Registro público con rol `common`; solo superadmin puede asignar `superadmin`.
- Rate limit global y específico para login.
- Helmet, CORS configurable, límite de cuerpo y timeout de petición.
- `db_users.password` se almacena con bcrypt; `ALLOW_LEGACY_PASSWORDS=false` por defecto.
- En producción, usa un `JWT_SECRET` aleatorio, HTTPS, un usuario PostgreSQL con privilegios mínimos y autenticación en MongoDB.

## Documentación adicional

- [Cobertura de las 26 tablas](docs/cobertura.md)
- [Matriz de roles](docs/roles.md)
- [Despliegue en el VPS](docs/despliegue-vps.md)
- [Scripts de MongoDB](mongodb/README.md)
- [Servicio GraphQL](graphql/README.md)
- [Casos de prueba](tests/cases.md)
- Swagger UI: `http://localhost:4000/docs`
- Modelo y prácticas del repositorio: [readme principal](../readme.md)
