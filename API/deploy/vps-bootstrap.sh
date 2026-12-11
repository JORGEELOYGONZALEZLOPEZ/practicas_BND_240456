#!/usr/bin/env bash
# ============================================================================
# Despliegue rapido de la API hibrida en el VPS existente.
#
# Requisitos:
#   - Docker Engine + Compose v2.
#   - Proyecto copiado al VPS y .env.vps completo (ver docs/despliegue-vps.md).
#   - Puertos 40462 y 40463 abiertos en el firewall del VPS.
#   - MongoDB: base dedicada creada con mongodb/02, 04 y 05 (el script intenta
#     crearla si le pasas las credenciales root del contenedor).
#
# Uso:
#   bash deploy/vps-bootstrap.sh
#
#   # Opcional, para preparar tambien MongoDB en una base dedicada:
#   MONGO_ROOT_USER=superadmin_root MONGO_ROOT_PASSWORD='...' \
#     bash deploy/vps-bootstrap.sh
# ============================================================================
set -euo pipefail

cd "$(dirname "$0")/.."

if ! command -v docker >/dev/null 2>&1; then
  echo "[error] Docker no esta instalado en el VPS." >&2
  exit 1
fi
if ! docker compose version >/dev/null 2>&1; then
  echo "[error] Falta Docker Compose v2 (docker compose)." >&2
  exit 1
fi

if [ ! -f .env.vps ]; then
  cp .env.vps.example .env.vps
  chmod 600 .env.vps
  echo "[error] Se creo .env.vps desde la plantilla." >&2
  echo "        Edita secretos y credenciales y vuelve a ejecutar." >&2
  exit 1
fi

COMPOSE=(docker compose --env-file .env.vps -f docker-compose.vps.yml)

echo "== Validando docker-compose.vps.yml =="
"${COMPOSE[@]}" config --quiet

echo "== Construyendo imagenes =="
"${COMPOSE[@]}" build api
"${COMPOSE[@]}" --profile graphql build graphql

echo "== Creando esquema y aplicando migraciones SQL =="
"${COMPOSE[@]}" run --rm --no-deps api npm run db:migrate

echo "== Creando cuentas demo (SEED_PASSWORD de .env.vps) =="
"${COMPOSE[@]}" run --rm --no-deps api npm run seed:users

# MongoDB dedicado: la base de la Unidad 2 rechaza los documentos de esta API.
if [ -n "${MONGO_ROOT_USER:-}" ] && [ -n "${MONGO_ROOT_PASSWORD:-}" ]; then
  MONGO_CONTAINER="${MONGO_CONTAINER:-mongodb}"
  MONGO_DB_NAME="$(grep -E '^MONGO_DB_NAME=' .env.vps | head -n1 | cut -d= -f2- | tr -d '"')"
  MONGO_DB_NAME="${MONGO_DB_NAME:-ecommerce_hybrid_nosql}"
  if docker ps --format '{{.Names}}' | grep -qx "$MONGO_CONTAINER"; then
    echo "== Preparando MongoDB ($MONGO_DB_NAME) =="
    docker cp mongodb "$MONGO_CONTAINER:/tmp/mongodb"
    for file in 02_collections_schemas.js 04_indexes.js 05_views.js; do
      docker exec -e MONGO_DB_NAME="$MONGO_DB_NAME" "$MONGO_CONTAINER" \
        mongosh -u "$MONGO_ROOT_USER" -p "$MONGO_ROOT_PASSWORD" \
        --authenticationDatabase admin --quiet --file "/tmp/mongodb/$file"
    done
  else
    echo "[warn] No existe el contenedor $MONGO_CONTAINER; se omite MongoDB." >&2
  fi
else
  echo "[warn] Sin MONGO_ROOT_USER/MONGO_ROOT_PASSWORD: no se preparo MongoDB." >&2
  echo "       Ejecuta mongodb/02, 04 y 05 con MONGO_DB_NAME dedicada." >&2
fi

echo "== Levantando API y GraphQL mejorado =="
"${COMPOSE[@]}" up -d api
"${COMPOSE[@]}" --profile graphql up -d graphql

echo "== Esperando salud local =="
for _ in $(seq 1 30); do
  if curl -fsS http://127.0.0.1:40462/health >/tmp/api-health.json 2>/dev/null; then
    cat /tmp/api-health.json
    echo
    break
  fi
  sleep 2
done

curl -fsS http://127.0.0.1:40463/health || true
echo
echo "Listo. Swagger: http://127.0.0.1:40462/docs"
