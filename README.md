# Sureno_persona

# Sistema Bibliotecario — Laboratorio 01

Primer incremento funcional: esquema inicial de identidad y API REST para administrar personas.

## Tecnologías

PostgreSQL 17, Docker Compose, NestJS, TypeScript, TypeORM, Node.js y npm.

## Arquitectura

El backend NestJS expone los recursos Persona, Rol y UsuarioRol y persiste mediante TypeORM en PostgreSQL. La base se ejecuta en Docker con volumen persistente. El DER integral preliminar incluye identidad, catálogo y circulación; este incremento implementa Persona, Rol y la asignación UsuarioRol, sin CRUD de Usuario.

## Estructura

- `backend/`: API NestJS para Persona, Rol y UsuarioRol.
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

## API Persona, Rol y UsuarioRol

- `POST /persona`
- `GET /persona`
- `GET /persona/:id`
- `PATCH /persona/:id`
- `DELETE /persona/:id`

Rol y asignación de rol a usuario:

- `POST /rol`, `GET /rol`, `GET /rol/:id`, `PATCH /rol/:id`, `DELETE /rol/:id`
- `POST /usuario-rol`, `GET /usuario-rol`, `GET /usuario-rol/:id`, `PATCH /usuario-rol/:id`, `DELETE /usuario-rol/:id`

Se validan DTOs, UUID, nombres de rol y duplicidad de identificaciones/nombres/parejas usuario-rol. Los roles y asignaciones permiten CRUD físico; un rol referenciado no se puede borrar. Los recursos inexistentes retornan 404.

## Git

El flujo del repositorio usa `jefferson-dev` para desarrollo, `pruebas-yepez` para pruebas y `main` como rama estable. El Laboratorio 04 publica `v0.3.0` después de aprobar lint, cobertura, regresión PostgreSQL y autenticación HTTP.

## Pruebas realizadas

- Jest: 5 suites y 34 pruebas aprobadas; incluye 11 casos de RolService y 11 de UsuarioRolService.
- `npm run build`: correcto.
- `npm run lint`: correcto.
- Cobertura: RolService 90 % sentencias/100 % ramas; UsuarioRolService 93,54 % sentencias/100 % ramas.
- CRUD de Rol y UsuarioRol verificado por HTTP contra PostgreSQL: altas, consultas, PATCH, duplicidad (409), FK inválida (400), restricción FK al borrar rol (409), DELETE y 404 posterior. Los datos temporales se limpiaron y se comprobó que no quedaron registros QA.
- El CRUD de Persona fue comprobado previamente con `curl` y PostgreSQL.
- Laboratorio 02: `docs/lab02_evidencias.md`; evidencia de Rol/UsuarioRol: `docs/lab03_roles_evidencias.md`; evidencia del Laboratorio 01: `database/evidencias.md`.

## Laboratorio 04: identidad y JWT

Implementa registro transaccional, verificación por OTP en Mailpit, login con JWT de 30 minutos y autorización administrativa para Persona, Rol y UsuarioRol. El OTP vence en 10 minutos, admite cinco intentos y se guarda como HMAC-SHA-256.

Desde la raíz, con Docker Desktop iniciado y los secretos locales configurados en `.env`:

```bash
bash scripts/lab04/preparar.sh
bash scripts/lab04/verificar.sh todo
```

Para iniciar la API, desde `backend/`, ejecutar `npm run start:dev`. La aplicación lee `backend/.env` y completa las variables faltantes desde `.env` de la raíz; el entorno del proceso tiene prioridad.

Con la API disponible en `http://localhost:3000`, ejecutar en otra terminal:

```bash
node scripts/lab04/demo.mjs --pausa
```

La demostración usa datos ficticios nuevos, comprueba F01–F18, el CRUD administrativo y el reenvío. Lee el OTP del Mailpit local y pausa para capturas sin mostrar JWT ni secretos. Conserva las cuentas de demostración como evidencia; elimina los recursos temporales del CRUD.

Las instrucciones de capturas están en [docs/lab04_capturas.md](docs/lab04_capturas.md); los resultados de validación, en [docs/lab04_evidencias.md](docs/lab04_evidencias.md). La promoción local autorizada se realiza con `bash scripts/lab04/promover-admin.sh USERNAME`.
