# Evidencias de ejecución — Laboratorio 01

Fecha: 2026-12-01. Los resultados HTTP siguientes fueron ejecutados por Jefferson en su terminal local, según la salida compartida en esta conversación.

## Entorno e instalación

| Comprobación | Comando | Resultado observado |
|---|---|---|
| Node.js | `node --version` | `v24.4.1` |
| npm | `npm --version` | `11.4.2` |
| Docker Engine | `docker version --format '{{.Server.Version}}'` | `29.6.1` |
| PostgreSQL | `docker compose ps` | `biblioteca-postgres`, imagen `postgres:17`, saludable, puerto `5434:5432`; volumen `biblioteca_pgdata` creado por Compose. |
| Esquema | `docker exec ... psql ... -c '\dt'` | Se listaron `persona`, `rol`, `usuario` y `usuario_rol`. |
| Exportación | `docker exec biblioteca-postgres pg_dump -U biblioteca -d biblioteca_db --schema-only --no-owner --no-privileges > database/01_schema.sql` | Ejecutado desde la raíz del proyecto; `ls -lh` reportó 5.0 KB. |
| Persistencia | `SELECT count(*) AS personas_restantes FROM persona;` | Resultado `0` después de eliminar a Ana por HTTP. |
| Dependencias backend | `npm install --no-audit --no-fund` | `added 745 packages in 41s`. |

## Backend

| Comprobación | Comando | Resultado |
|---|---|---|
| Unitarias | `npm test -- --runInBand` | 3 suites aprobadas, 12 pruebas aprobadas (10 de PersonaService: C01–C10). |
| Build | `npm run build` | Exit code 0. |
| Lint | `npm run lint` | Exit code 0. |

## Pruebas HTTP

La persona creada fue Ana Perez, UUID `0905ea1c-87af-45ca-98f6-54d4d518b02f`.

| Operación | Resultado observado |
|---|---|
| POST `/persona` | `201 Created`; devolvió UUID y `estado: true`. |
| GET `/persona` | `200 OK`; devolvió a Ana. |
| GET `/persona/:id` | `200 OK`; devolvió a Ana. |
| PATCH `/persona/:id` con teléfono `0989898980` | `200 OK`; devolvió el teléfono actualizado. |
| POST con correo `correo-invalido` | `400 Bad Request`; `correo must be an email`. |
| DELETE `/persona/:id` | `200 OK`; cuerpo vacío. |
| GET `/persona/:id` después del DELETE | `404 Not Found`; `Persona ... no encontrada`. |

La consulta SQL final y la exportación de esquema se ejecutaron desde la terminal del usuario y sus salidas fueron compartidas en la conversación.
