# Despliegue de la API híbrida en el VPS

Esta guía integra la API REST con el stack que **ya existe** en el VPS de la
Unidad 2. No se crean bases nuevas ni se reemplazan PostgreSQL, MongoDB,
pgAdmin, Mongo Express o GraphQL.

## 1. Inventario de servicios existentes

| Servicio | Contenedor de referencia | Puerto host | Uso |
|---|---|---:|---|
| PostgreSQL (Unidad 1) | `postgres_db` | `40456` | Base `ecommerce_sql` |
| pgAdmin | `pgadmin` | `40458` | Administración SQL |
| MongoDB (Unidad 2, `--auth`) | `mongodb` | `40459` | Base `ecommerce_nosql` |
| Mongo Express | `mongo_express` | `40460` | Administración NoSQL |
| GraphQL (Unidad 2) | `graphql_api` | `40461` | `POST/GET /graphql` (esquema clásico) |
| **API REST (nueva)** | `ecommerce_api_vps` | **`40462`** | `/api/v1`, `/docs`, `/health` |
| **GraphQL mejorado (nuevo, opcional)** | `ecommerce_graphql_vps` | **`40463`** | `/graphql` con JWT y `/health` |

> El puerto `40462` es la propuesta por defecto (`API_HOST_PORT`). Puedes usar
> otro libre; solo debe coincidir con el proxy inverso.

Nombres reales de contenedores y red:

```bash
docker ps --format 'table {{.Names}}\t{{.Ports}}\t{{.Status}}'
docker network ls
```

### Estado observado del VPS (10/12/2026)

| Comprobación | Resultado |
|---|---|
| Puertos `22`, `40456`, `40458`, `40459`, `40460`, `40461` | abiertos |
| Puertos `80`, `443`, `40462` | cerrados (sin HTTPS ni API publicada) |
| `api.proyectos-integradores-7b-itiid.tech` | sin registro DNS |
| GraphQL `40461` | activo, pero con el esquema clásico de la Unidad 2: `addReview` recibe `user_id` y no existe `offset` |

`npm run check:remote` reproduce estas comprobaciones sin credenciales y guarda
evidencia en `tests/results/remote-*.json`. El GraphQL de este repositorio es
más estricto (JWT obligatorio, `user_id` derivado del token, `offset` y
`ReviewResult`), por eso se publica aparte en `40463` sin reemplazar al de la
Unidad 2.

### Validación en local (10/12/2026)

Antes de tocar el VPS se ejecutó el stack completo en local con PostgreSQL y
MongoDB portables (sin Docker ni permisos de administrador), usando los mismos
scripts de migración y seed:

| Suite | Resultado | Evidencia |
|---|---|---|
| `check:connections` | 16 OK, 0 WARN, 0 FAIL | consola |
| `test:api` | 72 PASS, 0 FAIL, 0 SKIP | `tests/results/api-*.json` |
| `test:load` | 17 PASS, 0 FAIL, 0 SKIP | `tests/results/simulation-*.json` |
| `test:graphql` | 10 PASS, 0 FAIL, 0 SKIP | `tests/results/graphql-*.json` |

Esto valida endpoints REST, simulaciones, integridad SQL-NoSQL y GraphQL. La
asignatura pendiente sigue siendo ejecutar lo mismo contra el VPS real con
`API_URL`/`GRAPHQL_URL` públicos.

Además, el 10/12/2026 se ejecutaron las tres suites con la API local conectada
a las **bases reales del VPS**: PostgreSQL 16 en `40456` (esquema `ecommerce`,
26 tablas) y MongoDB en `40459` (base dedicada `ecommerce_hybrid_nosql`).
Resultado: `test:api` 72 PASS, `test:load` 17 PASS, `test:graphql` 10 PASS,
sin fallos. El contenedor de la API aún no está publicado en `40462` porque el
despliegue requiere acceso SSH al VPS.

## 2. Requisitos previos

1. Docker y Docker Compose instalados en el VPS.
2. DNS `api.<tu-dominio>` apuntando a la IP del VPS (para HTTPS).
3. Credenciales de PostgreSQL y MongoDB (no se versionan).
4. Respaldos recientes:

```bash
# PostgreSQL (ajusta usuario/base)
docker exec postgres_db pg_dump -U <usuario> -d ecommerce_sql -Fc > /root/backup_sql_$(date +%F).dump

# MongoDB
docker exec mongodb mongodump --uri="mongodb://<usuario>:<clave>@127.0.0.1:27017/?authSource=admin" \
  --db ecommerce_nosql --archive=/tmp/ecommerce_nosql.gz --gzip
docker cp mongodb:/tmp/ecommerce_nosql.gz /root/backup_nosql_$(date +%F).gz
```

## 3. Preparar variables de entorno

```bash
cd /opt/ecommerce-api        # ruta donde se copió el proyecto
cp .env.vps.example .env.vps
nano .env.vps
chmod 600 .env.vps
```

Valores que **debes** cambiar:

- `JWT_SECRET` (64 hex) y `GRAPHQL_JWT_SECRET` (el mismo valor).
- `POSTGRES_PASSWORD` o `DATABASE_URL`.
- `MONGO_URI` con usuario/clave y `authSource=admin`.
- `PUBLIC_URL` y `CORS_ORIGIN` con el dominio real.
- `SEED_PASSWORD` para usuarios sintéticos.
- `SIMULATION_MAX_COUNT` / `SIMULATION_MAX_BATCH` según RAM/CPU.

Genera el secreto:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### ¿`host.docker.internal` o nombre de contenedor?

- `host.docker.internal` funciona con `extra_hosts` del compose y usa los
  puertos publicados (`40456`, `40459`). Es la opción por defecto y no requiere
  conocer la red interna.
- Si prefieres red interna, agrega la red externa al compose y usa
  `POSTGRES_HOST=postgres_db`, `MONGO_URI=mongodb://usuario:clave@mongodb:27017/...`.
  La red debe existir; verifica con `docker network ls`.

### MongoDB: usar una base dedicada

La base `ecommerce_nosql` de la Unidad 2 tiene validadores JSON Schema con
campos en español (`calle`, `ciudad`, `codigo_postal`, `guia`, `estatus`). Los
documentos de esta API (`street`, `city`, `postal_code`, `current_status`,
`events`) **no pasan esos validadores** y devuelven error 121. Por eso la API
debe usar su propia base, por ejemplo `ecommerce_hybrid_nosql`, sin tocar los
datos de la Unidad 2:

```bash
# En el VPS, desde la carpeta del proyecto
docker cp mongodb mongodb:/tmp/mongodb
for f in 02_collections_schemas.js 04_indexes.js 05_views.js; do
  docker exec -e MONGO_DB_NAME=ecommerce_hybrid_nosql mongodb \
    mongosh -u superadmin_root -p 'CLAVE_ROOT' --authenticationDatabase admin \
    --file /tmp/mongodb/$f
done
```

Ajusta `MONGO_DB_NAME` y `MONGO_URI` en `.env.vps` a esa base. Si creas el
usuario técnico con `01_users_roles.js`, recuerda que queda en esa base:
usa `authSource=ecommerce_hybrid_nosql` o crea el usuario en `admin` y concede
roles sobre la base nueva.

## 4. Verificar conexiones antes de levantar la API

```bash
ENV_FILE=.env.vps npm run check:connections
```

El script comprueba:

- conexión PostgreSQL, 26 tablas, migración `buyer_ID`/`idempotency_key` y vistas;
- conexión MongoDB, cuatro colecciones, cinco vistas e índices;
- conteo de documentos y de eventos de `tb_logs`.

Si falla la migración:

```bash
ENV_FILE=.env.vps npm run db:migrate
```

> `db:migrate` aplica `sql/00_schema_postgresql.sql` a `sql/04_views.sql` en
> orden. Es idempotente (`CREATE TABLE IF NOT EXISTS`). No borra datos.

### Crear usuario técnico de PostgreSQL (mínimo privilegio)

```bash
docker exec -i postgres_db psql -U <admin> -d ecommerce_sql < sql/02_db_roles.sql
```

Ajusta la contraseña del rol `ecommerce_api` en ese script **antes** de
ejecutarlo y usa la misma en `.env.vps`.

### Crear usuario técnico de MongoDB

```bash
docker exec -i mongodb mongosh -u <root> -p <clave> --authenticationDatabase admin \
  < mongodb/01_users_roles.js
```

## 5. Construir y levantar la API

Despliegue automatizado (recomendado):

```bash
# En el VPS, dentro del proyecto API con .env.vps ya editado:
bash deploy/vps-bootstrap.sh

# Si ademas quieres preparar la base MongoDB dedicada:
MONGO_ROOT_USER=superadmin_root MONGO_ROOT_PASSWORD='CLAVE_ROOT' \
  bash deploy/vps-bootstrap.sh
```

El script valida el compose, construye las imagenes, crea el esquema
`ecommerce`, aplica las 6 migraciones, siembra las cuentas demo, prepara
MongoDB (si recibe credenciales root), levanta la API y el perfil `graphql`, y
comprueba `/health` en `40462` y `40463`.

Paso a paso equivalente:

```bash
docker compose --env-file .env.vps -f docker-compose.vps.yml config --quiet
docker compose --env-file .env.vps -f docker-compose.vps.yml up -d --build
docker compose --env-file .env.vps -f docker-compose.vps.yml ps
docker compose --env-file .env.vps -f docker-compose.vps.yml logs --tail=100 api
```

`--env-file .env.vps` es obligatorio para que el compose lea `API_HOST_PORT`,
`GRAPHQL_HOST_PORT` y los demás valores de ese archivo. Sin él, Docker Compose
solo interpola el `.env` del directorio.

Para levantar también el GraphQL mejorado en `40463` (sin tocar el de `40461`):

```bash
docker compose --env-file .env.vps -f docker-compose.vps.yml --profile graphql up -d --build
```

Comprobaciones locales en el VPS:

```bash
curl -fsS http://127.0.0.1:40462/health
curl -fsS http://127.0.0.1:40462/openapi.json | head -c 200
curl -fsS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:40462/docs
```

## 6. HTTPS con proxy inverso

### Opción A: Caddy (recomendada)

```bash
sudo cp deploy/Caddyfile /etc/caddy/Caddyfile
sudo sed -i 's/api.proyectos-integradores-7b-itiid.tech/api.TU-DOMINIO.tech/' /etc/caddy/Caddyfile
sudo systemctl reload caddy
```

Caddy obtiene el certificado automáticamente si el DNS ya apunta al VPS.

### Opción B: Nginx + Certbot

```bash
sudo cp deploy/nginx-api.conf /etc/nginx/sites-available/ecommerce-api
sudo ln -s /etc/nginx/sites-available/ecommerce-api /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d api.TU-DOMINIO.tech
```

Resultado esperado:

| URL | Uso |
|---|---|
| `https://api.TU-DOMINIO.tech/docs` | Swagger UI con Authorize |
| `https://api.TU-DOMINIO.tech/openapi.json` | Contrato OpenAPI |
| `https://api.TU-DOMINIO.tech/api/v1` | Base REST |
| `https://api.TU-DOMINIO.tech/health` | Salud sin secretos |
| `https://api.TU-DOMINIO.tech/graphql` | GraphQL mejorado (proxy a `40463`) |

El GraphQL heredado de la Unidad 2 sigue disponible sin proxy en
`http://IP-DEL-VPS:40461/graphql`.

## 7. Firewall

Mientras no exista HTTPS, puedes publicar la API directamente para las pruebas
remotas:

```bash
sudo ufw allow 22/tcp
sudo ufw allow 40462/tcp
sudo ufw allow 40463/tcp
sudo ufw enable
```

Cuando el proxy HTTPS funcione, cierra los puertos directos:

```bash
sudo ufw allow 80,443/tcp
sudo ufw delete allow 40462/tcp
sudo ufw delete allow 40463/tcp
```

Si el VPS usa un firewall del proveedor (Hostinger: *VPS → Firewall*), abre
`80`/`443` y, para la etapa de pruebas, `40462`/`40463` también. Los puertos
`40456`/`40459` deben quedar restringidos por IP o VPN: en la revisión actual
están abiertos a Internet.

No expongas `40456` (PostgreSQL) ni `40459` (MongoDB) sin restricción por
IP/VPN. Conserva `40458` y `40460` detrás de firewall o VPN.

## 8. Verificación remota (VPS-01, VPS-02, VPS-03)

0. **VPS-00:** desde tu equipo, comprueba puertos, DNS, pgAdmin, Mongo Express,
   GraphQL y API sin credenciales:

```bash
npm run check:remote
# Equivalente: VPS_HOST=5.183.9.45 VPS_TIMEOUT_MS=5000 npm run check:remote
```

   La evidencia queda en `tests/results/remote-*.json`.

1. **VPS-01:** abre `https://api.TU-DOMINIO.tech/docs`, usa Authorize con el
   JWT de `POST /api/v1/auth/login` y ejecuta `GET /api/v1/products`.
2. **VPS-02:** reinicia sin borrar volúmenes:

```bash
docker compose --env-file .env.vps -f docker-compose.vps.yml restart
# o recrea el contenedor:
docker compose --env-file .env.vps -f docker-compose.vps.yml up -d --force-recreate
```

   Después repite un `GET /api/v1/users` y comprueba que los datos siguen.
   **No ejecutes `down -v`.**
3. **VPS-03:** verifica `/health`, `GET /api/v1/catalogs/roles`, el endpoint
   GraphQL y los administradores web.

## 9. Persistencia y actualizaciones

- Los datos viven en los volúmenes de las Unidades 1 y 2; la API no crea
  volúmenes propios.
- Para actualizar la API:

```bash
git pull
docker compose --env-file .env.vps -f docker-compose.vps.yml up -d --build
docker compose --env-file .env.vps -f docker-compose.vps.yml logs --tail=50 api
```

- Los cambios de esquema se aplican con `sql/` y `mongodb/`, nunca editando
  datos a mano.

## 10. Reversión

```bash
docker compose --env-file .env.vps -f docker-compose.vps.yml down
# Restaurar imagen anterior si se etiquetó:
docker tag ecommerce-hybrid-api:anterior ecommerce-hybrid-api:1.0.0
docker compose --env-file .env.vps -f docker-compose.vps.yml up -d
```

Los datos permanecen intactos tras `down` (sin `-v`).

## 11. Problemas comunes

| Síntoma | Causa probable | Acción |
|---|---|---|
| `/health` = `degraded` | Credenciales o puerto incorrectos | Revisa `.env.vps` y `check:connections` |
| `ECONNREFUSED host.docker.internal:40456` | Postgres no escucha en el host o firewall | Verifica `docker ps` y `ss -lntp` |
| `Authentication failed` en Mongo | `authSource` o usuario incorrecto | Ajusta `MONGO_URI` |
| `permission denied for table` | Rol SQL sin privilegios | Aplica `sql/02_db_roles.sql` |
| Swagger carga sin esquemas | `SWAGGER_ENABLED=false` | Actívalo y recrea el contenedor |
| 502 en HTTPS | API caída o puerto distinto | `docker compose ... ps` y `logs` |
| `addReview` pide `user_id` o rechaza `offset` | Estás en el GraphQL heredado de `40461` | Usa `40463` o el proxy `/graphql` del perfil `graphql` |
