# Pruebas y CI de Rol

**Objetivo aprobado:** incorporar lint, cobertura unitaria e integración PostgreSQL de Rol junto con Persona, en `pruebas-rol`, sin incluir el fallo intencional de `prueba-ci-fallida`.

**Arquitectura:** conservar NestJS, Jest, TypeORM y PostgreSQL 17. Ejecutar las suites de integración en serie y aislar las tablas de Rol en un esquema de pruebas. No configurar despliegue sin destino definido.

## Tareas

- [x] Ampliar `backend/src/rol/rol.service.spec.ts` para cubrir la propagación de errores inesperados y errores PostgreSQL no relacionados con duplicados o referencias.
- [x] Agregar `backend/src/rol/rol.integration.spec.ts`: persistencia, duplicados, listado, consulta, actualización, borrado y rol asignado; comprobar también la ausencia de cambios tras operaciones rechazadas.
- [x] Generalizar `test:unit` y `test:integration` en `backend/package.json`; agregar scripts específicos de Rol y ampliar lint a `test/`.
- [x] Actualizar `.github/workflows/ci.yml` para lint, cobertura de Persona/Rol, compilación e integración de ambas suites.
- [x] Ejecutar lint, unitarias, integración y build. Revisar el diff y documentar comandos de ejecución y subida.

## Verificación

Los scripts de unitarias deben excluir todos los archivos `*.integration.spec.ts`. El script de integración debe descubrir Persona y Rol. La cobertura de ambos servicios debe incluir las ramas de conflicto y propagación de errores. Las pruebas de Rol deben detectar duplicados y borrados bloqueados por una FK real. Se verificará la separación con los comandos específicos y generales.

La integración requiere `DB_TEST_PASSWORD`, usuario `biblioteca_test`, base `biblioteca_test_db` y puerto `5435` (o `DB_TEST_PORT` para una instancia temporal independiente).

## Resultado

Lint, build, 44 unitarias y 13 pruebas de integración aprobadas. Suite completa: 57/57. Cobertura de ambos servicios: 100 %. PostgreSQL 17 temporal eliminado tras verificar. No se modificó código de producción de Rol ni se configuró despliegue. Los cambios se dejan sin commit para que el usuario los registre y suba con los comandos de `docs/pruebas-rol.md`.
