#!/usr/bin/env bash
set -euo pipefail
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
[[ -f "$ROOT_DIR/.env" ]] || { echo 'Falta .env en la raíz.' >&2; exit 1; }
while IFS='=' read -r key value; do
  case "$key" in
    JWT_SECRET|OTP_PEPPER) export "$key=$value" ;;
  esac
done < "$ROOT_DIR/.env"
: "${JWT_SECRET:?Falta JWT_SECRET en .env de la raíz.}"
: "${OTP_PEPPER:?Falta OTP_PEPPER en .env de la raíz.}"
cd "$ROOT_DIR/backend"
export DB_NAME=biblioteca_test DB_HOST=127.0.0.1 DB_PORT=5434 DB_USER=biblioteca
npm test -- codigo.service.spec.ts --runInBand
npm run test:e2e:lab04
npm run build
echo 'Pruebas y compilación finalizadas.'
