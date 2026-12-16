#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
set -a
source .env
set +a
: "${POSTGRES_PASSWORD:?Falta POSTGRES_PASSWORD}"
: "${DB_TEST_PASSWORD:?Falta DB_TEST_PASSWORD}"
compose=(-f docker-compose.yml -f lab04-kit/plantillas/docker-compose.lab04.yml)
docker compose "${compose[@]}" up -d --wait postgres mailpit
docker compose exec -T postgres psql -U biblioteca -d biblioteca_db -v ON_ERROR_STOP=1 < database/02_auth.sql
if [[ "$(docker compose exec -T postgres psql -U biblioteca -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname='biblioteca_test'")" != 1 ]]; then
  docker compose exec -T postgres createdb -U biblioteca biblioteca_test
  docker compose exec -T postgres psql -U biblioteca -d biblioteca_test -v ON_ERROR_STOP=1 < database/01_schema.sql
fi
docker compose exec -T postgres psql -U biblioteca -d biblioteca_test -v ON_ERROR_STOP=1 < database/02_auth.sql
docker compose exec -T postgres psql -U biblioteca -d biblioteca_db -v ON_ERROR_STOP=1 -c "INSERT INTO rol(nombre, descripcion) VALUES ('Rol_prueba', 'Verificacion Lab04') ON CONFLICT (nombre) DO NOTHING;"
if docker container inspect biblioteca-postgres-test >/dev/null 2>&1; then
  docker start biblioteca-postgres-test
else
  docker run -d --name biblioteca-postgres-test -p 127.0.0.1:5435:5432 \
    -e POSTGRES_USER=biblioteca_test -e POSTGRES_DB=biblioteca_test_db \
    -e POSTGRES_PASSWORD="$DB_TEST_PASSWORD" postgres:17
fi
for intento in {1..30}; do
  if docker exec biblioteca-postgres-test pg_isready -U biblioteca_test -d biblioteca_test_db >/dev/null; then
    echo 'Entorno listo: PostgreSQL 5434, regresion 5435, SMTP 1025, Mailpit http://localhost:8025'
    exit 0
  fi
  sleep 1
done
echo 'PostgreSQL de regresion no esta disponible.' >&2
exit 1
