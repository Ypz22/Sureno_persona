# CRUD de roles y asignaciones — Plan

> Ejecución inline autorizada por la solicitud del usuario.

**Goal:** implementar APIs CRUD de `rol` y `usuario_rol` sobre el esquema PostgreSQL existente, con pruebas Jest y evidencias.

**Architecture:** dos módulos NestJS independientes con entidad, DTO, servicio y controlador. `UsuarioRol` referencia las columnas UUID existentes sin implementar la entidad ni el CRUD de Usuario; PostgreSQL conserva las FK y unicidad.

**Tech Stack:** NestJS, TypeScript, TypeORM, PostgreSQL 17, class-validator, Jest.

**Spec:** `docs/Laboratorio01_Comandos.pdf` (columnas y constraints de `rol`/`usuario_rol`; continuación CRUD de rol) y `docs/Laboratorio02_Pruebas_Unitarias.pdf` (mocks TypeORM, diez casos, cobertura y regresión).

## Constraints
- `rol`: UUID PK, nombre VARCHAR(50) único/not null, descripcion VARCHAR(255) nullable, estado boolean default true.
- `usuario_rol`: UUID PK, id_usuario/id_rol UUID FK, fecha_asignacion timestamp default current timestamp, estado boolean default true, unique(id_usuario,id_rol).
- No agregar CRUD de Usuario, autenticación ni otros módulos.
- No publicar a remoto; Git permanece fuera de alcance por instrucción previa.

## Review Focus
- nombre duplicado en alta/actualización -> ConflictException; pruebas R02/R08.
- pareja usuario/rol duplicada -> ConflictException; prueba UR02.
- UUIDs referenciales inexistentes -> BadRequestException desde FK; prueba UR03.
- recurso inexistente en lectura/actualización/eliminación -> NotFoundException; pruebas R05/R07/R10 y UR06/UR08/UR10.
- eliminar rol que conserva asignaciones -> ConflictException por FK; prueba R11.

## Tasks
1. Escribir primero tests unitarios para RoleService; ejecutarlos en rojo, implementar entidad/DTO/service/controller/module, registrar módulo, ejecutar en verde.
2. Repetir TDD para UsuarioRolService con tests de unicidad y FK, DTOs, entidad, controlador y módulo.
3. Ejecutar suites, coverage, build y lint; probar endpoints HTTP usando datos temporales válidos de Usuario y Rol.
4. Guardar matrices y resultados reales en `docs/lab03_roles_evidencias.md`; probar y restaurar una regresión controlada para C06 de cada servicio.
