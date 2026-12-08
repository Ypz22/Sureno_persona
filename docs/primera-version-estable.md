# Primera version estable: v1.0.0

El flujo de promocion es `jefferson-dev` → `pruebas-yepez` → `main`, mediante pull requests.

El PR de pruebas hacia main identifica la version `v1.0.0`. El tag Git se crea sobre el commit que llegue a main, no sobre el PR ni sobre un commit previo de desarrollo.

El job de version estable de `.github/workflows/ci.yml` se ejecuta solamente para un push a main y despues de aprobar `validar-backend` e `integracion-postgresql`. Conserva las pruebas y el reporte de cobertura de Persona y Rol y exige el 100 % de cobertura del backend.

Al terminar correctamente el pipeline de main, GitHub mostrara el tag anotado `v1.0.0`, con el mensaje `Primera version estable`. El job solo tiene permiso de escritura de contenido para publicar ese tag. Las ejecuciones siguientes conservan el tag existente sin moverlo.

Este cambio no publica un despliegue ni crea automaticamente una GitHub Release. El PR final se deja abierto para revision y fusion manual.

## Segunda version estable

La version v2.0.0 mantiene las comprobaciones y la cobertura completa del 100 %, y diferencia lint, unitarias, cobertura e integracion de Persona y Rol. El workflow actual usa el job `segunda-version-estable` para publicar `v2.0.0` al aprobar CI tras el push a main. El tag anterior `v1.0.0` se conserva.
