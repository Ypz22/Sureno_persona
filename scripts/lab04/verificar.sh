#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
set -a
source .env
set +a
cd backend
case "${1:-todo}" in
  calidad)
    npm run lint
    npm run build
    ;;
  unitarias)
    npm run test:cov
    ;;
  auth)
    export DB_NAME=biblioteca_test DB_HOST=127.0.0.1 DB_PORT=5434 DB_USER=biblioteca
    npm test -- codigo.service.spec.ts --runInBand
    npm run test:e2e:lab04
    ;;
  regresion)
    npm test -- --runInBand --runTestsByPath src/persona/persona.service.spec.ts
    npm run test:unit:rol
    npm run test:integration
    ;;
  todo)
    npm run lint
    npm run build
    export DB_NAME=biblioteca_test DB_HOST=127.0.0.1 DB_PORT=5434 DB_USER=biblioteca
    NODE_OPTIONS=--experimental-vm-modules npm test -- --runInBand --coverage
    ;;
  *) echo 'Uso: bash scripts/lab04/verificar.sh [calidad|unitarias|auth|regresion|todo]' >&2; exit 1 ;;
esac
