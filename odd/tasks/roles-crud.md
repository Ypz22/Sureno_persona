# CRUD independiente de roles

## Objetivo y motivo

Implementar el CRUD REST de roles en el backend NestJS, de forma independiente de Persona. El modelo objetivo contiene `id` UUID, `codigo` varchar(40), `nombre` varchar(80) y `descripcion` opcional tipo text. El esquema conceptual y el SQL actual difieren de este modelo, por lo que se alinearán con la definición indicada preservando la relación existente de `usuario_rol` con roles.

## Alcance autorizado y restricciones

- Añadir entidad, DTOs, servicio, controlador y módulo de roles; registrar el módulo en la aplicación.
- Alinear el modelo conceptual y el esquema SQL para los campos solicitados.
- No relacionar roles con Persona.
- ROL-1 se entregó sin pruebas, por la instrucción inicial del usuario.
- Añadir ahora pruebas unitarias Jest para el servicio de roles, por autorización explícita posterior.
- No cambiar flujos de persona ni implementar migraciones destructivas.

## Ruta y configuración

- Ruta: delegated direct. El mapeo requirió inspeccionar 5+ archivos; el writer se delega porque el cambio toca varios archivos no triviales.
- CodeGraph no disponible: falta `.codegraph/` y `gentle-ai codegraph init` no existe en el entorno; se usó la exploración de archivos permitida.
- Espejo Engram pendiente: el CLI no reconoce el proyecto `sureno_persona`; el guardado anterior también falló al abrir el lock en `/home/luissagnay/.engram/` por permisos de solo lectura.
- ROL-1: no se ejecutaron pruebas por instrucción inicial del usuario. Para ROL-2, runner confirmado: Jest (`backend/package.json`); tarea solo de cobertura sobre comportamiento ya implementado, sin cambios a código productivo.
- Forecast inicial ROL-1: 220 líneas; total observado: 166. ROL-2 registró 206 líneas (200 inserciones y 6 eliminaciones); acumulado de los dos commits de trabajo: 372, bajo el umbral aproximado de 400. Estrategia de entrega: `ask-on-risk` (default).

## Criterios de aceptación

- `GET /roles`, `GET /roles/:id`, `POST /roles`, `PATCH /roles/:id` y `DELETE /roles/:id` siguen las convenciones NestJS existentes.
- El UUID se valida en la ruta; los DTOs validan longitudes máximas de código y nombre y permiten descripción opcional.
- La persistencia usa TypeORM y el esquema coincide con el modelo solicitado; ningún vínculo con Persona.
- El módulo queda registrado en `AppModule`.
- Se añaden pruebas unitarias del servicio para éxito, errores 404/409 y propagación de errores de base de datos.

## Tareas

- [x] ROL-1 — Implementar el CRUD independiente y alinear el esquema conceptual/SQL.
  - Ruta: delegated direct (mapeo de 5+ archivos y escritura de múltiples archivos no triviales).
  - Verificación prevista: inspección del diff y `npm run build` en `backend`; no ejecutar pruebas.
  - Resultado: CRUD independiente implementado; esquema SQL y diagrama conceptual alineados. Se conserva `nombre` único; `codigo` no es único. La eliminación responde 409 si el rol está asignado mediante `usuario_rol`.
  - Verificación observada: `npm run build` en `backend` terminó con código 0; `git diff --check` terminó con código 0. Pruebas no ejecutadas por instrucción del usuario.
  - Evidencia/commit: `8ed6513` (`feat: add independent roles CRUD`), 161 inserciones y 5 eliminaciones (166 líneas de cambio registradas por Git).
- [x] ROL-2 — Añadir pruebas unitarias Jest del servicio de roles.
  - Ruta: direct inline (un archivo de prueba, patrón existente identificado por mapeo delegado; sin cambios productivos).
  - Configuración: Jest 29 + ts-jest; cubrir create, findAll, findOne/404, update/404/409, remove/409 y propagación de errores SQL.
  - Verificación prevista: `npm test -- --runInBand src/roles/roles.service.spec.ts` desde `backend`.
  - Resultado: 13 casos cubren operaciones CRUD, errores 404/409 y propagación de errores de persistencia; no se modificó código productivo.
  - Verificación observada: la spec de roles pasó (13/13); la suite unitaria bajo `src` pasó (2 suites, 23/23).
  - Evidencia/commit: `d72726f` (`test: cover roles service with Jest`), 200 inserciones y 6 eliminaciones.

## Progreso y siguiente paso

ROL-1 permanece completa en `8ed6513`; ROL-2 está completa en `d72726f`. Las pruebas unitarias de `src` pasan (23/23). El espejo Engram sigue pendiente por la falta de un proyecto `sureno_persona` registrado y el permiso de solo lectura del almacenamiento local.
