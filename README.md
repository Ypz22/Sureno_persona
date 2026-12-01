# Sistema Bibliotecario — Laboratorio 01

Primer incremento funcional: esquema inicial de identidad y API REST para administrar personas.

## Tecnologías

PostgreSQL 17, Docker Compose, NestJS, TypeScript, TypeORM, Node.js y npm.

## Arquitectura

El backend NestJS expone el recurso Persona y persiste mediante TypeORM en PostgreSQL. La base se ejecuta en Docker con volumen persistente. El DER integral preliminar incluye identidad, catálogo y circulación; este incremento implementa solo Persona.

## Estructura

- `backend/`: API NestJS (fuentes del recurso Persona).
- `database/01_schema.sql`: DDL versionable para persona, usuario, rol y usuario_rol.
- `database/02_modelo.mmd`: DER Mermaid preliminar completo.
- `docker-compose.yml`: PostgreSQL 17 en puerto 5434.
- `.env.example`: plantilla de configuración; copiar a `.env`.

## Configuración y ejecución

1. Copia `.env.example` a `.env` y define `POSTGRES_PASSWORD` localmente.
2. Ejecuta `docker compose up -d`.
3. Aplica el esquema: `docker compose exec -T postgres psql -U biblioteca -d biblioteca_db < database/01_schema.sql`.
4. En `backend/`, configura `DB_HOST=localhost`, `DB_PORT=5434`, `POSTGRES_USER=biblioteca`, `POSTGRES_DB=biblioteca_db`, `POSTGRES_PASSWORD=<la contraseña local>`.
5. Instala dependencias y ejecuta el backend con `npm install` y `npm run start:dev`.

## Datos

El esquema respeta las columnas y restricciones de la guía. Usuario referencia de forma única a Persona; Usuario y Rol se relacionan mediante UsuarioRol con unicidad de pareja. El DER ampliado se encuentra en `database/02_modelo.mmd`.

## API Persona

- `POST /persona`
- `GET /persona`
- `GET /persona/:id`
- `PATCH /persona/:id`
- `DELETE /persona/:id`

Se validan DTOs, formato de correo, UUID y duplicidad de identificación. El borrado es físico; la búsqueda inexistente retorna 404.

## Git

Flujo previsto: commit inicial en `master`, ramas `pruebas` y `desarrollo`, trabajo incremental en `desarrollo`, integración y verificación en `pruebas`, y promoción a `master` solo al aprobar las verificaciones. Publicación remota pendiente de autorización.

## Pruebas realizadas

- Jest: 3 suites y 12 pruebas aprobadas (10 de PersonaService).
- `npm run build`: correcto.
- `npm run lint`: correcto.
- API comprobada con `curl`: POST 201; listado, consulta y PATCH 200; correo inválido 400; DELETE 200 y consulta tras eliminar 404.
- PostgreSQL 17 en Docker Compose aparece saludable y se verificó la existencia de las cuatro tablas.
- `pg_dump` generó `database/01_schema.sql` (5.0 KB). La consulta de conteo posterior al DELETE devolvió 0.
- Laboratorio 02, matriz, cobertura y regresión: `docs/lab02_evidencias.md`. Evidencias del Laboratorio 01: `database/evidencias.md`.
