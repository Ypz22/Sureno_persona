# Evidencia de CI para Persona y Rol

Este cambio de documentacion permite ejecutar nuevamente el pipeline mediante un pull request hacia `main`, despues de integrar las pruebas de Rol en el PR #5.

## Capturas del pull request

1. Abrir la pestana **Checks** del PR y capturar el resultado de `validar-backend` e `integracion-postgresql`.
2. En `validar-backend`, capturar los pasos **Validar lint**, **Pruebas unitarias y cobertura de PersonaService y RolService** y **Compilar backend NestJS**.
3. En `integracion-postgresql`, capturar **Ejecutar pruebas de integracion de Persona y Rol**.
4. En el resumen del workflow, comprobar que este disponible el artefacto `cobertura-persona-rol`.

## Resultados esperados

- Lint y compilacion sin errores.
- 75 pruebas unitarias aprobadas; 17 corresponden a Rol.
- Cobertura de todos los archivos de produccion del backend: 100 % en sentencias, ramas, funciones y lineas.
- 13 pruebas de integracion aprobadas; 11 corresponden a Rol.

Los resultados esperados incluyen las pruebas adicionales para cubrir controladores, configuracion, arranque y errores de UsuarioRol. La evidencia definitiva es la salida real de GitHub Actions para este PR.

Este pipeline verifica integracion continua. No realiza despliegues automaticos.
