# CRUD independiente de roles

## Objetivo y motivo

Implementar el CRUD REST de roles en el backend NestJS, de forma independiente de Persona. El modelo objetivo contiene `id` UUID, `codigo` varchar(40), `nombre` varchar(80) y `descripcion` opcional tipo text. El esquema conceptual y el SQL actual difieren de este modelo, por lo que se alinearán con la definición indicada preservando la relación existente de `usuario_rol` con roles.

## Alcance autorizado y restricciones

- Añadir entidad, DTOs, servicio, controlador y módulo de roles; registrar el módulo en la aplicación.
- Alinear el modelo conceptual y el esquema SQL para los campos solicitados.
- No relacionar roles con Persona.
- No añadir ni ejecutar pruebas en esta entrega, por instrucción del usuario.
- No cambiar flujos de persona ni implementar migraciones destructivas.

## Ruta y configuración

- Ruta: delegated direct. El mapeo requirió inspeccionar 5+ archivos; el writer se delega porque el cambio toca varios archivos no triviales.
- CodeGraph no disponible: falta `.codegraph/` y `gentle-ai codegraph init` no existe en el entorno; se usó la exploración de archivos permitida.
- Espejo Engram pendiente: `engram save` no pudo abrir el lock en `/home/luissagnay/.engram/` por permisos de solo lectura.
- TDD para esta entrega: no ejecutar pruebas por instrucción explícita del usuario. Runner del proyecto identificado como Jest (`backend/package.json`); no se usará en esta tarea.
- Forecast inicial: ~220 líneas agregadas/eliminadas de autoría, excluyendo archivos generados. Estrategia de entrega: `ask-on-risk` (default); umbral aproximado: 400 líneas.

## Criterios de aceptación

- `GET /roles`, `GET /roles/:id`, `POST /roles`, `PATCH /roles/:id` y `DELETE /roles/:id` siguen las convenciones NestJS existentes.
- El UUID se valida en la ruta; los DTOs validan longitudes máximas de código y nombre y permiten descripción opcional.
- La persistencia usa TypeORM y el esquema coincide con el modelo solicitado; ningún vínculo con Persona.
- El módulo queda registrado en `AppModule`.
- No se crean ni ejecutan pruebas.

## Tareas

- [x] ROL-1 — Implementar el CRUD independiente y alinear el esquema conceptual/SQL.
  - Ruta: delegated direct (mapeo de 5+ archivos y escritura de múltiples archivos no triviales).
  - Verificación prevista: inspección del diff y `npm run build` en `backend`; no ejecutar pruebas.
  - Resultado: CRUD independiente implementado; esquema SQL y diagrama conceptual alineados. Se conserva `nombre` único; `codigo` no es único. La eliminación responde 409 si el rol está asignado mediante `usuario_rol`.
  - Verificación observada: `npm run build` en `backend` terminó con código 0; `git diff --check` terminó con código 0. Pruebas no ejecutadas por instrucción del usuario.
  - Evidencia/commit: `8ed6513` (`feat: add independent roles CRUD`), 161 inserciones y 5 eliminaciones (166 líneas de cambio registradas por Git).

## Progreso y siguiente paso

Exploración completada; CRUD Persona usa TypeORM con repositorio, DTOs con `class-validator` y UUID pipe. ROL-1 está implementada, compilada y registrada en el commit indicado. Próximo paso: sincronizar este documento con Engram cuando sus permisos permitan la escritura.
