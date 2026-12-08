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
npm run test:cov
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

`validar-backend` ejecuta lint, unitarias con cobertura de todo el backend y umbral obligatorio del 100 % en sentencias, ramas, funciones y lineas y compilación. Guarda el artefacto `cobertura-persona-rol`. Después, `integracion-postgresql` levanta PostgreSQL 17 y ejecuta las dos suites usando el secreto `DB_TEST_PASSWORD`.

La configuración actual cubre integración continua. El despliegue automático requiere definir un servidor o plataforma de destino.

## Guardar y subir desde la raíz del proyecto

```bash
git status
git add .github/workflows/ci.yml backend/package.json backend/src/usuario-rol/usuario-rol.service.spec.ts backend/test/app.module.spec.ts backend/test/crud.controllers.spec.ts backend/test/main.spec.ts backend/test/usuario-rol.entity.spec.ts docs/pruebas-rol.md docs/evidencia-ci-rol.md
git commit -m "test: completar cobertura del backend al 100 por ciento"
git push origin evidencia-ci-rol
```

Estos cambios actualizan la rama `evidencia-ci-rol` y su PR #6 hacia `main`. La funcionalidad de Rol ya se integro mediante el PR #5.

## Verificación local

Verificado el 8 de diciembre de 2026:

- Lint general y de Rol: correctos.
- Unitarias: 75 pruebas aprobadas; 17 de Rol. Incluye rutas HTTP, configuracion y arranque.
- Cobertura de todos los archivos de produccion en src/: 100 % en sentencias, ramas, funciones y lineas. Se excluyen del denominador solo los archivos de pruebas (*.spec.ts).
- Integración sobre PostgreSQL 17 temporal: 13 pruebas aprobadas; 11 de Rol y 2 de Persona.
- Suite completa: 88 pruebas aprobadas en 11 suites.
- Compilación: correcta.

El contenedor temporal se eliminó tras la verificación. Los checks remotos se ejecutarán cuando se suba la rama o se abra el PR.
