# Laboratorio 02 — Pruebas unitarias de PersonaService

## Alcance ejecutado

Las pruebas usan Jest y un repositorio simulado mediante `getRepositoryToken(Persona)`. No dependen de PostgreSQL ni de Docker. El archivo de pruebas está en `backend/src/persona/persona.service.spec.ts`, siguiendo la ubicación indicada por la guía.

## Matriz de casos C01–C10

| Caso | Método | Escenario | Mock del repositorio | Resultado esperado / aserción |
|---|---|---|---|---|
| C01 | `create` | Registro correcto | `create` devuelve Persona; `save` resuelve Persona | Devuelve la Persona y prepara/guarda los datos. |
| C02 | `create` | Identificación duplicada | `save` rechaza con `QueryFailedError`, código PostgreSQL `23505` | Rechaza con `ConflictException`. |
| C03 | `findAll` | Listado con personas | `find` resuelve la lista | Devuelve la lista recibida. |
| C04 | `findOne` | UUID existente | `findOneBy` resuelve Persona | Devuelve Persona y busca por `id_persona`. |
| C05 | `update` | Actualización correcta | `findOneBy` resuelve Persona; `save` resuelve Persona actualizada | Devuelve los datos actualizados. |
| C06 | `findOne` | UUID inexistente | `findOneBy` resuelve `null` | Rechaza con `NotFoundException`. |
| C07 | `update` | Actualizar UUID inexistente | `findOneBy` resuelve `null` | Rechaza con `NotFoundException` y no guarda. |
| C08 | `update` | Identificación duplicada | `findOneBy` resuelve Persona; `save` rechaza con código `23505` | Rechaza con `ConflictException`. |
| C09 | `remove` | Eliminación física correcta | `findOneBy` resuelve Persona; `remove` resuelve | Llama `remove` con la Persona encontrada. |
| C10 | `remove` | Eliminar UUID inexistente | `findOneBy` resuelve `null` | Rechaza con `NotFoundException` y no elimina. |

Los diez tests usan Arrange–Act–Assert y restablecen el fixture entre ejecuciones.

## Ejecuciones observadas

| Comando | Resultado |
|---|---|
| `npm test -- --runInBand --runTestsByPath src/persona/persona.service.spec.ts` | 10/10 aprobados. |
| `npm test -- --runInBand` | 3 suites aprobadas, 12/12 pruebas aprobadas (incluye los specs de aplicación y controlador). |
| `npm run build` | Exit code 0. |
| `npm run lint` | Exit code 0. |
| `npm run test:cov -- --runInBand --runTestsByPath src/persona/persona.service.spec.ts` | 10/10 aprobados y reporte HTML generado en `coverage/lcov-report/index.html`. |

### Cobertura comparativa de PersonaService

| Medición | Sentencias | Ramas | Funciones | Líneas |
|---|---:|---:|---:|---:|
| Inicial, C01 y C06 | 46,15 % | 14,28 % | 42,85 % | 40,9 % |
| Final, C01–C10 | 92,3 % | 100 % | 100 % | 90,9 % |

La cobertura final de sentencias y ramas supera la meta de 80 % propuesta por la guía. Las líneas no cubiertas son las dos rutas que vuelven a lanzar errores de base de datos que no corresponden a duplicados (líneas 17 y 37 de `persona.service.ts` en el reporte). Los escenarios C02 y C08 ejercitan el tratamiento de duplicidad en `create` y `update`.

## Regresión controlada

Se reemplazó temporalmente en `findOne()` el `throw new NotFoundException(...)` por `return null as unknown as Persona`. Al ejecutar:

```bash
npm test -- --runInBand --runTestsByPath src/persona/persona.service.spec.ts -t C06
```

C06 falló como se esperaba: la promesa se resolvió con `null` en lugar de rechazarse con `NotFoundException` (exit code 1). Se restauró el servicio original y se volvió a ejecutar la suite focalizada: 10/10 casos aprobados.

## Uso de Codex y decisiones

**Prompt del usuario aplicado:** “ahora si revisa el docuemnto 2 de pruebas y realiza todo el laboratorio”. Se revisó el PDF, se contrastaron los casos con los métodos existentes y se implementaron las pruebas y evidencias solicitadas.

**Prompt de análisis de la guía usado como criterio:** analizar `PersonaService` y su prueba existente; definir escenarios positivos y negativos C01–C10, con método, mocks, resultado y aserción, basándose en el comportamiento real y sin inventar métodos.

Decisiones técnicas:

1. Se conservó C01 (crear) y C06 (UUID inexistente), que son los ejemplos establecidos por la guía; se asignaron C02–C05 y C07–C10 a ramas existentes de los cinco métodos.
2. Para demostrar duplicidad se usó un `QueryFailedError` simulado con código PostgreSQL `23505`, que es el código que inspecciona el servicio.
3. Se mantuvo el spec junto al servicio, en la ubicación de la guía, y se limitó `collectCoverageFrom` a `src/persona/persona.service.ts` para que el porcentaje represente PersonaService y no fuentes no relacionadas.
4. No fue necesario modificar código de producción; la regresión temporal fue restaurada.

## Control de versiones

No se realizó commit ni push en este laboratorio porque el usuario había indicado anteriormente que se omitiera Git por el momento. La guía solicita registrar los cambios en la rama `desarrollo`; esa parte queda pendiente si el usuario decide reanudar el trabajo de Git.
