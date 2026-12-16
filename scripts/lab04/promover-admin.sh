#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
usuario="${1:?Uso: bash scripts/lab04/promover-admin.sh USERNAME}"
[[ "$usuario" =~ ^[a-zA-Z0-9._-]{4,30}$ ]] || { echo 'Username invalido' >&2; exit 1; }
docker compose exec -T postgres psql -U biblioteca -d biblioteca_db -v ON_ERROR_STOP=1 \
  -c "INSERT INTO usuario_rol(id_usuario,id_rol) SELECT u.id_usuario,r.id_rol FROM usuario u CROSS JOIN rol r WHERE u.username='$usuario' AND r.nombre='ADMINISTRADOR' ON CONFLICT (id_usuario,id_rol) DO UPDATE SET estado=TRUE;"
docker compose exec -T postgres psql -U biblioteca -d biblioteca_db -v ON_ERROR_STOP=1 \
  -c "SELECT u.username,r.nombre,ur.estado FROM usuario u JOIN usuario_rol ur USING(id_usuario) JOIN rol r USING(id_rol) WHERE u.username='$usuario';"
