$ErrorActionPreference = 'Stop'
$raiz = Split-Path -Parent $PSScriptRoot
$kit = Join-Path $PSScriptRoot 'plantillas'
$backend = Join-Path $raiz 'backend'
$modulo = Join-Path $backend 'src\app.module.ts'
if (-not (Test-Path (Join-Path $backend 'package.json'))) { throw 'No existe backend/package.json: extraiga lab04-kit en la raíz del repositorio.' }
if (-not (Test-Path (Join-Path $backend 'src\persona\entities\persona.entity.ts'))) { throw 'Falta el CRUD Persona del Laboratorio 01.' }
if (-not (Test-Path (Join-Path $raiz '.env'))) { throw 'Falta .env en la raíz del proyecto.' }
if (-not (Test-Path (Join-Path $raiz 'database\01_schema.sql'))) { throw 'Falta database/01_schema.sql del Laboratorio 01.' }
if (Test-Path (Join-Path $backend 'src\auth')) { throw 'La carpeta backend/src/auth ya existe. Revise antes de instalar: no se sobrescribirá.' }
if (Test-Path (Join-Path $raiz 'database\02_auth.sql')) { throw 'Ya existe database/02_auth.sql. Revíselo antes de instalar para no sobrescribirlo.' }
if (-not (Test-Path $modulo)) { throw 'No se encontró app.module.ts.' }
$original = Get-Content $modulo -Raw
if ($original -match 'AuthModule') { throw 'AuthModule ya está configurado. No repita la instalación.' }
foreach ($pat in @('host\s*:\s*''localhost''', 'port\s*:\s*5434', 'username\s*:\s*''biblioteca''', 'database\s*:\s*''biblioteca_db''', 'imports\s*:\s*\[')) {
  if ($original -notmatch $pat) { throw "El app.module.ts no coincide con la guía 01 ($pat). Ajustar manualmente; se evitó sobrescribir." }
}
Write-Host '1/5 Copiando estructura repetitiva, pruebas y SQL incremental (NO YAML)...'
New-Item -ItemType Directory -Force (Join-Path $backend 'src\auth') | Out-Null
Copy-Item (Join-Path $kit 'src\auth\*') (Join-Path $backend 'src\auth') -Recurse -Force
Write-Host 'IMPORTANTE: codigo.service.ts, jwt.strategy.ts, roles.decorator.ts y roles.guard.ts se crean A MANO según la guía.'
Copy-Item (Join-Path $kit 'test\jest-lab04.json') (Join-Path $backend 'test\jest-lab04.json') -Force
Copy-Item (Join-Path $kit 'test\auth.e2e-spec.ts') (Join-Path $backend 'test\auth.e2e-spec.ts') -Force
Copy-Item (Join-Path $kit 'database\02_auth.sql') (Join-Path $raiz 'database\02_auth.sql') -ErrorAction Stop
Write-Host 'SQL incremental creado en database/02_auth.sql: se aplicará en preparar-db.ps1.'

Write-Host '2/5 Actualizando app.module.ts (se crea copia de seguridad)...'
Copy-Item $modulo "$modulo.lab04.bak"
$texto = $original
$texto = [regex]::Replace($texto, 'host\s*:\s*''localhost''', "host: configService.get<string>('DB_HOST') ?? 'localhost'", 1)
$texto = [regex]::Replace($texto, 'port\s*:\s*5434', "port: Number(configService.get<string>('DB_PORT') ?? 5434)", 1)
$texto = [regex]::Replace($texto, 'username\s*:\s*''biblioteca''', "username: configService.get<string>('DB_USER') ?? 'biblioteca'", 1)
$texto = [regex]::Replace($texto, 'database\s*:\s*''biblioteca_db''', "database: configService.get<string>('DB_NAME') ?? 'biblioteca_db'", 1)
$texto = "import { AuthModule } from './auth/auth.module';`r`n" + $texto
$texto = [regex]::Replace($texto, 'imports\s*:\s*\[', 'imports: [AuthModule, ', 1)
Set-Content -Path $modulo -Value $texto -Encoding UTF8

Write-Host '3/5 Generando secretos locales si faltan...'
$envfile = Join-Path $raiz '.env'
$envText = Get-Content $envfile -Raw
foreach ($clave in @('JWT_SECRET', 'OTP_PEPPER')) {
  if ($envText -notmatch "(?m)^$clave=") {
    $valor = [Guid]::NewGuid().ToString('N') + [Guid]::NewGuid().ToString('N')
    Add-Content $envfile "`n$clave=$valor" -Encoding UTF8
  }
}
if ($envText -notmatch '(?m)^SMTP_HOST=') { Add-Content $envfile "`nSMTP_HOST=127.0.0.1" -Encoding UTF8 }
if ($envText -notmatch '(?m)^SMTP_PORT=') { Add-Content $envfile 'SMTP_PORT=1025' -Encoding UTF8 }
Write-Host '4/5 Archivos YAML: NO se crean ni se modifican.'
$gitignore = Join-Path $raiz '.gitignore'
foreach ($entrada in @('lab04-kit/', '*.lab04.bak', 'backend/coverage/')) {
  $actual = if (Test-Path $gitignore) { Get-Content $gitignore -Raw } else { '' }
  if ($actual -notmatch [regex]::Escape($entrada)) { Add-Content $gitignore "`n$entrada" -Encoding UTF8 }
}
Write-Host '5/5 Instalando dependencias y configurando script Jest...'
Push-Location $backend
try {
  npm install @nestjs/jwt @nestjs/passport passport passport-jwt bcryptjs nodemailer @nestjs/throttler class-validator class-transformer
  if ($LASTEXITCODE -ne 0) { throw 'Falló npm install.' }
  npm install --save-dev @types/passport-jwt @types/nodemailer supertest @types/supertest
  if ($LASTEXITCODE -ne 0) { throw 'Falló la instalación de dependencias de pruebas.' }
  node -e "const fs=require('fs');const p=require('./package.json');p.scripts['test:e2e:lab04']='jest --config test/jest-lab04.json --runInBand';fs.writeFileSync('package.json',JSON.stringify(p,null,2)+'\n');"
  if ($LASTEXITCODE -ne 0) { throw 'No se pudo actualizar package.json.' }
} finally { Pop-Location }
Write-Host 'Estructura repetitiva y SQL preparados. AHORA programa OTP, login JWT, estrategia y Guards; crea los YAML.' -ForegroundColor Green
Write-Host 'IMPORTANTE: revise git diff, cambios y .env antes de confirmar.'
