# Ejecuta SOLO las pruebas en la base biblioteca_test.
$ErrorActionPreference = 'Stop'
$raiz = Split-Path -Parent $PSScriptRoot
$env:DB_NAME = 'biblioteca_test'
$env:DB_HOST = '127.0.0.1'
$env:DB_PORT = '5434'
$env:DB_USER = 'biblioteca'
Push-Location (Join-Path $raiz 'backend')
try {
  npm test -- codigo.service.spec.ts --runInBand
  if ($LASTEXITCODE -ne 0) { throw 'Fallaron las pruebas unitarias.' }
  npm run test:e2e:lab04
  if ($LASTEXITCODE -ne 0) { throw 'Fallaron las pruebas HTTP o de integración.' }
  npm run build
  if ($LASTEXITCODE -ne 0) { throw 'Falló la compilación.' }
  Write-Host 'Pruebas de Lab 04 y build finalizados.' -ForegroundColor Green
} finally {
  Pop-Location
  Remove-Item Env:\DB_NAME -ErrorAction SilentlyContinue
  Remove-Item Env:\DB_HOST -ErrorAction SilentlyContinue
  Remove-Item Env:\DB_PORT -ErrorAction SilentlyContinue
  Remove-Item Env:\DB_USER -ErrorAction SilentlyContinue
}
