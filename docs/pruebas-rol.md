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

Por separado:

```bash
npm run lint:persona
npm run test:unit:persona
npm run test:cov:persona
npm run lint:rol
npm run test:unit:rol
npm run test:cov:rol
```

Con PostgreSQL de pruebas activo, configurar la contraseña en zsh sin mostrarla en pantalla:

```bash
read -s 'DB_TEST_PASSWORD?Contraseña de PostgreSQL: '
echo
export DB_TEST_PASSWORD
npm run test:integration:persona
npm run test:integration:rol
npm run test:integration
```

`test:unit` excluye todos los archivos `*.integration.spec.ts`. `test:integration` incluye Persona y Rol. El script original `test` conserva todas las pruebas y requiere PostgreSQL cuando se ejecuta la suite completa.

## GitHub Actions

`validar-backend` ejecuta lint, unitarias con cobertura de todo el backend y umbral obligatorio del 100 % en sentencias, ramas, funciones y lineas y compilación. Diferencia lint, unitarias y cobertura de Persona y Rol en pasos independientes. Guarda `cobertura-persona` y `cobertura-rol` para los servicios y `cobertura-backend` para todos los archivos de produccion, en directorios separados. Después, `integracion-postgresql` levanta PostgreSQL 17 y ejecuta cada suite en su propio paso usando el secreto `DB_TEST_PASSWORD`.

La configuración actual cubre integración continua. El despliegue automático requiere definir un servidor o plataforma de destino.

## Flujo de publicacion

Los cambios se promueven mediante PR desde `jefferson-dev` hacia `pruebas-yepez` y desde pruebas hacia `main`. En la segunda version estable, el push a main con ambos checks aprobados crea el tag anotado `v2.0.0`, sin modificar el tag `v1.0.0` existente. El PR final queda abierto para revision.

## Verificación local

Verificado el 8 de diciembre de 2026:

- Lint general y de Rol: correctos.
- Unitarias: 75 pruebas aprobadas; 17 de Rol. Incluye rutas HTTP, configuracion y arranque.
- Cobertura de todos los archivos de produccion en src/: 100 % en sentencias, ramas, funciones y lineas. Se excluyen del denominador solo los archivos de pruebas (*.spec.ts).
- Integración sobre PostgreSQL 17 temporal: 13 pruebas aprobadas; 11 de Rol y 2 de Persona.
- Suite completa: 88 pruebas aprobadas en 11 suites.
- Compilación: correcta.

El contenedor temporal se eliminó tras la verificación. Los checks remotos se ejecutarán cuando se suba la rama o se abra el PR.
