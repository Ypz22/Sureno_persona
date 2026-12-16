# Evidencias de ejecución del Laboratorio 04

Fecha: 16 de diciembre de 2026. Ejecución local en macOS. Los resultados siguientes fueron comprobados con el código de este incremento; no se dedujeron únicamente de la existencia de archivos.

## Implementación

Registro integrado en una transacción para Persona, Usuario, UsuarioRol y VerificacionUsuario. Contraseña protegida con bcrypt; OTP aleatorio de seis cifras, HMAC-SHA-256, comparación de tiempo constante, vencimiento de diez minutos y máximo de cinco intentos. Reenvío con invalidación de verificaciones anteriores. Login con JWT de treinta minutos, `token_type=Bearer` y `expires_in=30m`. La estrategia comprueba cuenta activa/verificada y obtiene los roles vigentes desde PostgreSQL. Persona, Rol y UsuarioRol requieren ADMINISTRADOR.

La aplicación completa las variables de `backend/.env` desde `.env` de la raíz; no se guardan secretos en Git. Las variables del proceso tienen prioridad.

## Entorno comprobado

| Recurso | Configuración observada |
|---|---|
| PostgreSQL de desarrollo | `biblioteca-postgres`, imagen PostgreSQL 17, puerto 5434, base `biblioteca_db`. |
| PostgreSQL de autenticación | Base separada `biblioteca_test` en el mismo contenedor; usada por I01–I08. |
| PostgreSQL de regresión | `biblioteca-postgres-test`, puerto 5435, usuario `biblioteca_test`, base `biblioteca_test_db`. |
| Mailpit | Contenedor saludable, SMTP 1025 e interfaz 8025. |
| Roles de desarrollo | ADMINISTRADOR, LECTOR y Rol_prueba. |
| Roles de autenticación de pruebas | ADMINISTRADOR y LECTOR. |
| Migración | `usuario.correo_verificado`, tabla e índice `verificacion_usuario` presentes. |
| Secretos locales | JWT_SECRET y OTP_PEPPER configurados, valores ocultos. |

## Verificación automatizada final

Comando desde la raíz:

```bash
bash scripts/lab04/verificar.sh todo
```

| Comprobación | Resultado |
|---|---|
| ESLint completo | Aprobado, cero errores. |
| Compilación NestJS | Aprobada. |
| Suite completa Jest | 19 suites y 145 pruebas aprobadas; cero fallos. |
| Cobertura global | 100 % de sentencias, ramas, funciones y líneas. |
| Unitarias sin PostgreSQL | 16 suites, 124 pruebas aprobadas; incluidas cuatro de CodigoService. |
| Integración Persona/Rol | Dos suites, 13 casos aprobados. |
| Integración HTTP auth | Ocho casos I01–I08 aprobados. |

I03 instala un trigger temporal exclusivamente en `biblioteca_test` para provocar el fallo de la tercera inserción y comprobar rollback. El log `fallo controlado para rollback` es deliberado y el trigger se elimina en `finally`. El aviso SMTP de las unitarias también es deliberado: comprueba que la cuenta se conserva si falla el envío.

I07 verifica GET/POST/PATCH/DELETE sin token y con LECTOR para los tres controladores protegidos. I08 verifica acceso administrativo y el ciclo completo de alta, consulta, actualización y eliminación de Persona y Rol. Las pruebas unitarias comprueban además OTP vencido, bloqueo tras cinco intentos y cuentas inactivas.

## Demostración funcional con Mailpit real

Comando ejecutado con NestJS disponible en el puerto 3000:

```bash
node scripts/lab04/demo.mjs
```

Cuenta ficticia de evidencia: `lector_bd33694c`; correo `ana.bd33694c@example.test`. Se conservó su registro y el correo en Mailpit para consulta. Los recursos temporales creados para el CRUD se eliminaron al terminar.

| Casos | Resultado observado |
|---|---|
| F01–F03 | Registro 201 con correo_enviado=true; duplicado 409; login sin verificar 401. |
| F04 | Mailpit recibió el correo con OTP de seis cifras y vencimiento de diez minutos. |
| F05–F06 | OTP incorrecto 400, correcto 201, reutilización 400. |
| F07–F08 | Contraseña incorrecta 401; login correcto 201; Bearer y 30m; `exp - iat = 1800`. |
| F09–F12 | Perfil sin token 401; perfil autenticado 200 con LECTOR; token inválido 401; administración 403. |
| F13–F16 | Persona y Rol devolvieron 401 sin JWT y 403 con LECTOR; se comprobó también UsuarioRol. |
| F17 | SQL mostró Persona–Usuario–LECTOR, correo_verificado=true, hash de longitud 64, intentos=1 y usado=true. |
| F18 | Promoción SQL local autorizada añadió ADMINISTRADOR; login 201; administración, Persona, Rol y UsuarioRol devolvieron 200. |
| CRUD adicional | Persona y Rol: alta 201, consulta/actualización/eliminación 200 y consulta posterior 404. |
| Reenvío adicional | Segunda cuenta ficticia, reenvío 201, OTP anterior 400 y nuevo OTP 201. |

La demo no muestra JWT, contraseñas ni hashes completos. El script `--pausa` permite repetir estas operaciones y fotografiar cada bloque; genera usuarios nuevos para evitar duplicados involuntarios.

## Incidencias resueltas

- ESLint detectaba `any` explícito y una importación `require()`; se sustituyeron por un tipo concreto e importación compatible con el proyecto, sin desactivar reglas.
- El login emitía JWT de una hora y omitía metadatos; se corrigió el contrato y se comprobó la duración real del token firmado.
- UsuarioRol estaba público; una prueba HTTP reprodujo el acceso 200 sin token antes de añadir autenticación y autorización administrativa.
- La contraseña activa del rol de regresión no coincidía con la configuración local ni con la inicial del contenedor. Se sincronizó el rol exclusivo de pruebas y los dos `.env`, conservando los datos y ocultando los valores. Las 13 pruebas de integración pasaron después.
- Los ejemplos entregados mezclaban puertos; los scripts de este repositorio usan 5434 para auth y 5435 para regresión.

## CI y entrega

El flujo de ramas del proyecto es `jefferson-dev → pruebas-yepez → main`, equivalente al flujo desarrollo → pruebas → master de la tarea. El pipeline ejecuta `validar-backend`, después `integracion-postgresql` y después `integrar-auth`. La creación de `v0.3.0` depende de los tres jobs y solamente se permite en un push aprobado a `main`. No se sobrescriben tags existentes.

Las capturas y comandos están en [lab04_capturas.md](lab04_capturas.md). Las URLs y estados de las ejecuciones remotas deben comprobarse en GitHub Actions después de integrar este incremento.
