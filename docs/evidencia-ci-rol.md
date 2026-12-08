# Evidencia de CI para Persona y Rol

La version estable v2.0.0 diferencia los pasos de Persona y Rol en el pipeline. El flujo de promocion es `jefferson-dev` → `pruebas-yepez` → `main`.

## Capturas del pull request

1. Abrir la pestana **Checks** del PR y capturar el resultado de `validar-backend` e `integracion-postgresql`.
2. En `validar-backend`, capturar por separado los pasos **Persona - Lint**, **Persona - Pruebas unitarias** y **Persona - Cobertura de PersonaService al 100 por ciento**.
3. Capturar **Rol - Lint**, **Rol - Pruebas unitarias** y **Rol - Cobertura de RolService al 100 por ciento**.
4. Capturar **Backend completo - Pruebas unitarias y cobertura al 100 por ciento** y **Compilar backend NestJS**.
5. En `integracion-postgresql`, capturar **Persona - Pruebas de integracion con PostgreSQL** y **Rol - Pruebas de integracion con PostgreSQL**.
6. En el resumen del workflow, comprobar los artefactos `cobertura-persona`, `cobertura-rol` y `cobertura-backend`.

## Resultados esperados

- Lint y compilacion sin errores.
- PersonaService: 14 unitarias. RolService: 17 unitarias. La suite completa de unitarias contiene 75 pruebas, incluidos controladores y otros componentes.
- Cobertura de todos los archivos de produccion del backend: 100 % en sentencias, ramas, funciones y lineas.
- 13 pruebas de integracion aprobadas; 11 corresponden a Rol.

Los resultados esperados incluyen las pruebas adicionales para cubrir controladores, configuracion, arranque y errores de UsuarioRol. La evidencia definitiva es la salida real de GitHub Actions para este PR.

Este pipeline verifica integracion continua. No realiza despliegues automaticos.
