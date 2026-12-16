#!/usr/bin/env bash
set -euo pipefail
KIT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$KIT_DIR/.." && pwd)"
BACKEND="$ROOT_DIR/backend"
TEMPLATES="$KIT_DIR/plantillas"
APP="$BACKEND/src/app.module.ts"
die() { echo "Error: $1" >&2; exit 1; }
[[ -f "$BACKEND/package.json" ]] || die 'No existe backend/package.json.'
[[ -f "$BACKEND/src/persona/entities/persona.entity.ts" ]] || die 'Falta la entidad Persona del laboratorio anterior.'
[[ -f "$ROOT_DIR/.env" ]] || die 'Falta .env en la raíz.'
[[ -f "$ROOT_DIR/database/01_schema.sql" ]] || die 'Falta database/01_schema.sql.'
[[ ! -e "$BACKEND/src/auth" ]] || die 'Ya existe backend/src/auth; revisa antes de sobrescribir.'
[[ ! -e "$ROOT_DIR/database/02_auth.sql" ]] || die 'Ya existe database/02_auth.sql; revisa antes de sobrescribir.'
[[ -f "$APP" ]] || die 'Falta backend/src/app.module.ts.'
grep -q 'TypeOrmModule.forRootAsync' "$APP" && grep -q 'host:' "$APP" && grep -q 'port:' "$APP" && grep -q 'username:' "$APP" && grep -q 'database:' "$APP" && grep -q 'imports: \[' "$APP" || die 'app.module.ts no coincide con la configuración base esperada.'
! grep -q AuthModule "$APP" || die 'AuthModule ya está configurado.'
mkdir -p "$BACKEND/src/auth" "$BACKEND/test"
cp -R "$TEMPLATES/src/auth/." "$BACKEND/src/auth/"
cp "$TEMPLATES/test/jest-lab04.json" "$BACKEND/test/"
cp "$TEMPLATES/test/auth.e2e-spec.ts" "$BACKEND/test/"
cp "$TEMPLATES/database/02_auth.sql" "$ROOT_DIR/database/02_auth.sql"
cp "$APP" "$APP.lab04.bak"
python3 - "$APP" <<'PY'
from pathlib import Path
import re, sys
p=Path(sys.argv[1]); s=p.read_text()
replacements = {
    'host': "host: config.get<string>('DB_HOST') ?? 'localhost',",
    'port': "port: Number(config.get<string>('DB_PORT') ?? 5434),",
    'username': "username: config.get<string>('DB_USER') ?? config.get<string>('POSTGRES_USER', 'biblioteca'),",
    'database': "database: config.get<string>('DB_NAME') ?? config.get<string>('POSTGRES_DB', 'biblioteca_db'),",
}
for field, replacement in replacements.items():
    s, count = re.subn(rf'^\s*{field}\s*:[^\n]*', '        ' + replacement, s, count=1, flags=re.MULTILINE)
    if count != 1:
        raise SystemExit(f'No se pudo adaptar la propiedad {field} en app.module.ts')
s="import { AuthModule } from './auth/auth.module';\n"+s
s=re.sub(r'imports\s*:\s*\[','imports: [AuthModule, ',s,count=1)
p.write_text(s)
PY
for key in JWT_SECRET OTP_PEPPER; do grep -q "^$key=" "$ROOT_DIR/.env" || echo "$key=$(openssl rand -hex 32)" >> "$ROOT_DIR/.env"; done
grep -q '^SMTP_HOST=' "$ROOT_DIR/.env" || echo 'SMTP_HOST=localhost' >> "$ROOT_DIR/.env"
grep -q '^SMTP_PORT=' "$ROOT_DIR/.env" || echo 'SMTP_PORT=1025' >> "$ROOT_DIR/.env"
touch "$ROOT_DIR/.gitignore"
for entry in 'lab04-kit/' '*.lab04.bak' 'backend/coverage/'; do grep -Fqx "$entry" "$ROOT_DIR/.gitignore" || echo "$entry" >> "$ROOT_DIR/.gitignore"; done
cd "$BACKEND"
npm install @nestjs/jwt@^11.0.2 @nestjs/passport@^11.0.5 passport passport-jwt bcryptjs nodemailer @nestjs/throttler class-validator class-transformer
npm install --save-dev @types/passport-jwt @types/nodemailer supertest @types/supertest
node -e "const fs=require('fs');const p=require('./package.json');p.scripts['test:e2e:lab04']='jest --config test/jest-lab04.json --runInBand';fs.writeFileSync('package.json',JSON.stringify(p,null,2)+'\\n');"
echo 'Instalación base lista. Falta implementar OTP, login JWT, estrategia, guards y CI.'
