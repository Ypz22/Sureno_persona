# Inicializar base local y base exclusiva de pruebas. Desde la raíz del repositorio.
$ErrorActionPreference = 'Stop'
$raiz = Split-Path -Parent $PSScriptRoot
$yaml = Join-Path $PSScriptRoot 'plantillas\docker-compose.lab04.yml'
if (-not (Test-Path $yaml)) { throw 'No se encontró docker-compose.lab04.yml en plantillas.'}
if (-not (Test-Path (Join-Path $raiz 'database\02_auth.sql'))) { throw 'Falta database/02_auth.sql: debe haber sido copiado por instalar.ps1; NO lo sobrescriba manualmente.' }
Push-Location $raiz
try {
  docker compose -f docker-compose.yml -f $yaml up -d postgres mailpit
  if ($LASTEXITCODE -ne 0) { throw 'Docker Compose no pudo iniciar PostgreSQL y Mailpit.' }
  $pg = (docker compose -f docker-compose.yml -f $yaml ps -q postgres).Trim()
  if (-not $pg) { throw 'No se encontró el contenedor PostgreSQL de este proyecto.' }
  Write-Host 'Aplicando migración al esquema de desarrollo biblioteca_db...'
  docker cp '.\database\02_auth.sql' "${pg}:/tmp/02_auth.sql"
  docker exec $pg psql -U biblioteca -d biblioteca_db -v ON_ERROR_STOP=1 -f /tmp/02_auth.sql
  if ($LASTEXITCODE -ne 0) { throw 'Falló la migración en biblioteca_db. Revise tablas previas.' }
  
 $hay = docker exec $pg psql -U biblioteca -d postgres -tAc "SELECT CASE WHEN EXISTS (SELECT 1 FROM pg_database WHERE datname='biblioteca_test') THEN 1 ELSE 0 END;"
  if ($LASTEXITCODE -ne 0) {  throw 'Error al consultar PostgreSQL.' }
  if ($hay -notin @('0', '1')) { throw 'Respuesta inesperada de PostgreSQL.' }
  
  if ($hay -ne '1') {
    Write-Host 'Creando biblioteca_test e importando el esquema de laboratorio 01...'
    docker exec $pg createdb -U biblioteca biblioteca_test
    if ($LASTEXITCODE -ne 0) { throw 'No se pudo crear biblioteca_test.' }
    docker cp '.\database\01_schema.sql' "${pg}:/tmp/01_schema.sql"
    docker exec $pg psql -U biblioteca -d biblioteca_test -v ON_ERROR_STOP=1 -f /tmp/01_schema.sql
    if ($LASTEXITCODE -ne 0) { throw 'Falló la importación del esquema; revise 01_schema.sql.' }
  } else { Write-Host 'biblioteca_test ya existe; no se importará otra vez el esquema inicial.' }
  docker cp '.\database\02_auth.sql' "${pg}:/tmp/02_auth.sql"
  docker exec $pg psql -U biblioteca -d biblioteca_test -v ON_ERROR_STOP=1 -f /tmp/02_auth.sql
  if ($LASTEXITCODE -ne 0) { throw 'Falló la migración en biblioteca_test.' }
  Write-Host 'Bases listas. Correo de prueba en http://localhost:8025' -ForegroundColor Green
} finally { Pop-Location }
