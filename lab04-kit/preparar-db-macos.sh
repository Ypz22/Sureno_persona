#!/usr/bin/env bash
set -euo pipefail
KIT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$KIT_DIR/.." && pwd)"
COMPOSE=(-f "$ROOT_DIR/docker-compose.yml" -f "$KIT_DIR/plantillas/docker-compose.lab04.yml")
AUTH_SQL="$ROOT_DIR/database/02_auth.sql"
BASE_SQL="$ROOT_DIR/database/01_schema.sql"
[[ -f "$AUTH_SQL" ]] || { echo 'Falta database/02_auth.sql; ejecuta instalar-macos.sh primero.' >&2; exit 1; }
[[ -f "$BASE_SQL" ]] || { echo 'Falta database/01_schema.sql.' >&2; exit 1; }
docker compose "${COMPOSE[@]}" up -d postgres mailpit
pg="$(docker compose "${COMPOSE[@]}" ps -q postgres)"
[[ -n "$pg" ]] || { echo 'No se encontró el contenedor PostgreSQL.' >&2; exit 1; }
docker cp "$AUTH_SQL" "$pg:/tmp/02_auth.sql"
docker exec "$pg" psql -U biblioteca -d biblioteca_db -v ON_ERROR_STOP=1 -f /tmp/02_auth.sql
exists="$(docker exec "$pg" psql -U biblioteca -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname='biblioteca_test'")"
if [[ "$exists" != 1 ]]; then
  docker exec "$pg" createdb -U biblioteca biblioteca_test
  docker cp "$BASE_SQL" "$pg:/tmp/01_schema.sql"
  docker exec "$pg" psql -U biblioteca -d biblioteca_test -v ON_ERROR_STOP=1 -f /tmp/01_schema.sql
fi
docker exec "$pg" psql -U biblioteca -d biblioteca_test -v ON_ERROR_STOP=1 -f /tmp/02_auth.sql
echo 'Bases listas. Mailpit: http://localhost:8025'
