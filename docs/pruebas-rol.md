# Pruebas de Persona y Rol

## Requisitos

- Node.js 22 o 24 y dependencias instaladas con `npm ci` en `backend/`.
- Para integración: PostgreSQL 17, usuario `biblioteca_test`, base `biblioteca_test_db`, puerto `5435` y contraseña en `DB_TEST_PASSWORD`.
- `DB_TEST_PORT` permite usar un puerto distinto sin modificar las pruebas.
- Usar una base exclusiva de pruebas: las suites limpian sus tablas antes de cada caso.

Rol utiliza el esquema `rol_integration_test`. La prueba de borrado con asignaciones reproduce la FK de `database/01_schema.sql` dentro de ese esquema; no crea usuarios ni modifica las tablas de la aplicación.

## Comandos desde backend/

```bash
npm run lint
npm run test:unit -- --coverage --collectCoverageFrom='src/{persona,rol}/*.service.ts'
npm run build
```

Solo Rol:

```bash
npm run lint:rol
npm run test:unit:rol -- --coverage --collectCoverageFrom=src/rol/rol.service.ts
```

Con PostgreSQL de pruebas activo, configurar la contraseña en zsh sin mostrarla en pantalla:

```bash
read -s 'DB_TEST_PASSWORD?Contraseña de PostgreSQL: '
echo
export DB_TEST_PASSWORD
npm run test:integration:rol
npm run test:integration
```

`test:unit` excluye todos los archivos `*.integration.spec.ts`. `test:integration` incluye Persona y Rol. El script original `test` conserva todas las pruebas y requiere PostgreSQL cuando se ejecuta la suite completa.

## GitHub Actions

`validar-backend` ejecuta lint, unitarias con cobertura de ambos servicios y compilación. Guarda el artefacto `cobertura-persona-rol`. Después, `integracion-postgresql` levanta PostgreSQL 17 y ejecuta las dos suites usando el secreto `DB_TEST_PASSWORD`.

La configuración actual cubre integración continua. El despliegue automático requiere definir un servidor o plataforma de destino.

## Guardar y subir desde la raíz del proyecto

```bash
git status
git add .github/workflows/ci.yml backend/package.json backend/eslint.config.mjs backend/src/persona/persona.integration.spec.ts backend/src/rol/rol.service.spec.ts backend/src/rol/rol.integration.spec.ts docs/pruebas-rol.md docs/superpowers/plans/2026-12-08-pruebas-rol.md
git commit -m "ci: agregar lint y pruebas de integracion para Rol"
git push -u origin pruebas-rol
gh pr create --base main --head pruebas-rol --title "Agregar lint y pruebas de Rol" --body "Agrega cobertura unitaria e integracion PostgreSQL de Rol y configura CI para Persona y Rol."
```

La rama parte de `pruebas-yepez`. Si el PR de esa rama hacia `main` sigue abierto, este PR también incluirá sus cambios hasta que se integren.

## Verificación local

Verificado el 8 de diciembre de 2026:

- Lint general y de Rol: correctos.
- Unitarias: 44 pruebas aprobadas; 17 de Rol.
- Cobertura de PersonaService y RolService: 100 % en sentencias, ramas, funciones y líneas.
- Integración sobre PostgreSQL 17 temporal: 13 pruebas aprobadas; 11 de Rol y 2 de Persona.
- Suite completa: 57 pruebas aprobadas en 7 suites.
- Compilación: correcta.

El contenedor temporal se eliminó tras la verificación. Los checks remotos se ejecutarán cuando se suba la rama o se abra el PR.
