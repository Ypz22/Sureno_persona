#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
echo 'Rama actual:'
git branch --show-current
echo 'Cambios pendientes:'
git status --short
echo 'Contenedores:'
docker ps --format 'table {{.Names}}\t{{.Status}}\t{{.Ports}}'
for base in biblioteca_db biblioteca_test; do
  echo "Roles en $base:"
  docker compose exec -T postgres psql -U biblioteca -d "$base" -c 'SELECT nombre FROM rol ORDER BY nombre;'
done
echo 'Esquema de autenticacion:'
docker compose exec -T postgres psql -U biblioteca -d biblioteca_db -c '\d verificacion_usuario'
docker compose exec -T postgres psql -U biblioteca -d biblioteca_db -c "SELECT column_name,data_type FROM information_schema.columns WHERE table_name='usuario' AND column_name='correo_verificado';"
node --env-file=.env -e 'for (const key of ["JWT_SECRET", "OTP_PEPPER"]) console.log(key + ": " + (process.env[key] ? "CONFIGURADO" : "FALTA")); console.log("SMTP_HOST=" + (process.env.SMTP_HOST || "127.0.0.1")); console.log("SMTP_PORT=" + (process.env.SMTP_PORT || "1025"));'
