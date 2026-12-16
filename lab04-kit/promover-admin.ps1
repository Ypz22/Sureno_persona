# Uso DOCENTE: asigna el rol ADMINISTRADOR a una cuenta existente en biblioteca_db.
# Ejecutar DESPUÉS de registrar y verificar una cuenta con demo.ps1.
param([Parameter(Mandatory=$true)][string]$Username)
$ErrorActionPreference='Stop'
if ($Username -notmatch '^[a-zA-Z0-9._-]{4,30}$') { throw 'Username inválido.' }
$raiz = Split-Path -Parent $PSScriptRoot
Push-Location $raiz
try {
  docker compose exec postgres psql -U biblioteca -d biblioteca_db -v ON_ERROR_STOP=1 -c "INSERT INTO usuario_rol(id_usuario,id_rol) SELECT u.id_usuario,r.id_rol FROM usuario u CROSS JOIN rol r WHERE u.username='$Username' AND r.nombre='ADMINISTRADOR' ON CONFLICT (id_usuario,id_rol) DO NOTHING;"
  if ($LASTEXITCODE -ne 0) { throw 'Falló la asignación del rol.' }
  Write-Host 'Ejecutó la asignación. Confirme que el comando devuelve INSERT 0 1 o que ya existía el rol.'
  Write-Host 'Vuelva a hacer login y solicite GET /auth/admin/usuarios con el JWT.'
} finally { Pop-Location }
