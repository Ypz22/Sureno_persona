# Laboratorio — Rol y UsuarioRol

## Alcance implementado

Se añadieron dos recursos NestJS sobre el esquema PostgreSQL documentado: `Rol` y `UsuarioRol`. No se implementó CRUD de `Usuario`.

- `Rol`: `id_rol` UUID PK, `nombre` VARCHAR(50) único/not null, `descripcion` VARCHAR(255) nullable y `estado` boolean default true.
- `UsuarioRol`: `id_usuario_rol` UUID PK, `id_usuario` e `id_rol` UUID, `fecha_asignacion` timestamp default CURRENT_TIMESTAMP, `estado` boolean default true y unicidad de `(id_usuario, id_rol)`. Las claves foráneas las aplica PostgreSQL.
- Rutas: CRUD bajo `/rol` y `/usuario-rol`.
- Manejo: UUID no encontrado -> 404; nombre o pareja duplicada -> 409; referencia foránea ausente al asignar -> 400; no se permite borrar Rol si aún tiene asignaciones -> 409.

## Pruebas unitarias

| Archivo | Casos | Resultado |
|---|---:|---|
| `backend/src/rol/rol.service.spec.ts` | R01–R11 | 11 aprobados. Incluye CRUD, duplicidad, no encontrado y rol referenciado. |
| `backend/src/usuario-rol/usuario-rol.service.spec.ts` | UR01–UR11 | 11 aprobados. Incluye asignación, pareja duplicada, FK ausente, CRUD y error inesperado. |
| Suite completa | 34 pruebas en 5 suites | Aprobadas. |

Los tests inyectan repositorios de TypeORM con `getRepositoryToken`; no necesitan PostgreSQL.

## Cobertura observada

Reporte de suite completa: `coverage/lcov-report/index.html`.

| Archivo de servicio | Sentencias | Ramas | Funciones | Líneas |
|---|---:|---:|---:|---:|
| `RolService` | 90 % | 100 % | 100 % | 88 % |
| `UsuarioRolService` | 93,54 % | 100 % | 100 % | 91,66 % |
| Proyecto completo, todas las suites | 58,16 % | 91,3 % | 58,69 % | 59,48 % |

La cobertura agregada es menor porque controladores, bootstrap y configuración no quedan ejercitados por pruebas unitarias de los servicios. Los dos servicios de negocio superan 80 % en sentencias y ramas.

## Regresión controlada

- Rol: se reemplazó temporalmente la excepción de `findOne()` por un retorno `null`. R05 falló porque la promesa se resolvió con null; al restaurar el `NotFoundException`, R05 pasó.
- UsuarioRol: se hizo el mismo cambio temporal en `findOne()`. UR06 falló por promesa resuelta con null; al restaurar, UR06 pasó.
- Ambos archivos de servicio están restaurados; no se dejó el defecto introducido.

## Verificaciones ejecutadas

- `npm test -- --runInBand`: 5 suites, 34/34 pruebas aprobadas.
- `npm run test:cov -- --runInBand`: completó y generó el reporte HTML.
- `npm run build`: correcto.
- `npm run lint`: correcto.

## Comprobación de PostgreSQL y pendiente HTTP

Con `docker exec biblioteca-postgres psql -U biblioteca -d biblioteca_db -c '\\d+ rol' -c '\\d+ usuario_rol'` se inspeccionaron las tablas reales. Se confirmaron sus tipos, defaults, PK, nombre único, pareja única de usuario-rol y FK hacia usuario y rol. En la consulta de conteos había 0 usuarios, 0 roles y 0 asignaciones, por lo que la base quedó sin datos de prueba.

La sesión de ejecución del agente no puede alcanzar `localhost:3000` ni abrir una conexión de red a PostgreSQL (`EPERM`). Sin embargo, el usuario confirmó desde su terminal que `GET /rol` responde `200 OK` con cuerpo vacío; el detalle está en la tabla siguiente. No se reportan otras respuestas HTTP sin evidencia. Para completar el resto de las pruebas, ejecutarlas desde una terminal local que sí alcance Docker y la API; para crear UsuarioRol hará falta un `id_usuario` existente. No se requiere cambiar el esquema.

### Evidencia HTTP compartida por el usuario

| Método y ruta | Resultado observado |
|---|---|
| `GET /rol` | `200 OK`, cuerpo `[]` (colección vacía). |
| `POST /rol` | `201 Created`; creó `ROL_PRUEBA_03`, UUID `4eaeded0-d6b8-44d7-a0c2-a1f989f1f950`, `estado: true`. |
| `GET /rol` con el rol creado | `200 OK`; listó `ROL_PRUEBA_03`. |
| `GET /rol/:id` | `200 OK`; devolvió el rol por UUID. |
| `PATCH /rol/:id` | `200 OK`; actualizó la descripción a `Descripción actualizada`. |
| `POST /rol` incompleto | `400 Bad Request`; el cuerpo omitido no permite verificar duplicidad. |
| `POST /rol` repetido | `409 Conflict`; rechazó `ROL_PRUEBA_03` con `Ya existe un rol con ese nombre`. |
| `POST /usuario-rol` | `201 Created`; asignó el rol al usuario temporal. UUID de asignación `2ae9d0fc-d6ea-4836-9882-3b0d997a0031`; `estado: true`. |
| `GET /usuario-rol` y `GET /usuario-rol/:id` | Ambos `200 OK`; listaron y devolvieron la asignación creada. |
| `PATCH /usuario-rol/:id` | `200 OK`; cambió `estado` a `false`. |
| `POST /usuario-rol` con pareja repetida | `409 Conflict`; rechazó la pareja usuario-rol duplicada. |
| `POST /usuario-rol` con rol UUID inexistente | `400 Bad Request`; rechazó la FK inválida. |
| `DELETE /rol/:id` mientras estaba asignado | `409 Conflict`; protegió la referencia FK. |
| `DELETE /usuario-rol/:id` | `200 OK`; eliminación física. |
| `GET /usuario-rol/:id` después de borrado | `404 Not Found`. |
| `DELETE /rol/:id` después de eliminar asignación | `200 OK`; eliminación física. |
| `GET /rol/:id` después de borrado | `404 Not Found`. |

Se creó en PostgreSQL un usuario temporal para probar asignaciones: `id_usuario` `bd3ad4bf-7495-4b89-a3db-cc1e8fe31dfc`, username `usuario_rol_qa`, con Persona de prueba `USRQA1203`. Después de las pruebas se eliminaron únicamente esos datos. Una consulta SQL confirmó cero filas para el usuario, la persona, el rol `ROL_PRUEBA_03` y las asignaciones asociadas.

Git sigue fuera de alcance por la indicación previa del usuario.
