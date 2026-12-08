# Laboratorio 02: pruebas unitarias — Plan

## Alcance

Usar `backend/test/persona.service.spec.ts` como ubicación existente. Mantener C01 (create correcto) y C06 (UUID inexistente) y añadir ocho casos derivados del comportamiento implementado en `PersonaService`. No cambiar producción salvo que una prueba evidencie un defecto. Git y publicación remota quedan excluidos por la indicación del usuario.

## Pasos y verificaciones

1. Medir cobertura inicial de C01 y C06 con `npm run test:cov -- --runInBand --runTestsByPath test/persona.service.spec.ts`.
2. Implementar C02–C10 con mocks TypeORM y Arrange/Act/Assert, cubriendo duplicidad, listado, lectura existente, actualización y eliminación exitosas y fallidas.
3. Ejecutar la suite focalizada, suite completa, cobertura, build y lint; ajustar solo pruebas o errores reales.
4. Introducir de forma temporal `return null as unknown as Persona` en `findOne`, ejecutar C06 y registrar que falla; restaurar el servicio y verificar nuevamente.
5. Documentar matriz C01–C10, uso de Codex, comandos, métricas iniciales/finales y evidencia de regresión en `database/evidencias.md`; actualizar README si hace falta.
