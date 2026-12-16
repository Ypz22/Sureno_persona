# Capturas para el documento del Laboratorio 04

Comandos para macOS con zsh, desde la raíz del repositorio. Usa `Cmd + Shift + 4` para seleccionar la zona de la captura. Cada imagen debe mostrar el comando o la operación y su resultado. Los títulos de esta guía pueden usarse como pies de figura.

## Preparación

Abre Docker Desktop. En la terminal:

```bash
cd /Users/jeffersonyepez/Construccion/taller-cicd
bash scripts/lab04/preparar.sh
```

No vuelvas a ejecutar el instalador del kit: el código ya está implementado. `preparar.sh` reutiliza las bases existentes y aplica la migración incremental. PostgreSQL de desarrollo y auth usa 5434; la regresión del Lab03 usa 5435. Mailpit usa SMTP 1025 e interfaz web 8025.

## Captura 01: entorno, roles y migración

```bash
bash scripts/lab04/entorno.sh
```

Captura los contenedores activos, los roles `ADMINISTRADOR`, `LECTOR` y `Rol_prueba` de `biblioteca_db`, los roles de `biblioteca_test`, la tabla `verificacion_usuario` y `correo_verificado`. Si no caben, divide esta evidencia en dos imágenes. Las claves deben aparecer solamente como `CONFIGURADO`.

## Captura 02: análisis estático y compilación

```bash
bash scripts/lab04/verificar.sh calidad
```

Captura `npm run lint` y `npm run build` sin errores. Lint y build pueden terminar sin imprimir una frase de éxito: el retorno normal al prompt confirma que finalizaron.

## Iniciar el servidor para las capturas funcionales

En la terminal 1:

```bash
cd /Users/jeffersonyepez/Construccion/taller-cicd/backend
npm run start:dev
```

Deja esa terminal abierta. En la terminal 2:

```bash
cd /Users/jeffersonyepez/Construccion/taller-cicd
node scripts/lab04/demo.mjs --pausa
```

El script comprueba cada estado HTTP y se detiene en cada captura. Pulsa Enter después de tomarla. Usa un usuario nuevo cada vez. No reinicies la demo a mitad del flujo; una ejecución completa tarda menos de diez minutos. Si repites inmediatamente la demo y aparece HTTP 429, espera 60 segundos para respetar el límite de solicitudes y empieza nuevamente.

| Captura | Qué fotografiar | Resultado que debe verse |
|---|---|---|
| 03 | Terminal: F01–F03 | Registro 201, duplicado 409, login antes de verificar 401; usuario y correo ficticios. |
| 04 | Navegador en `http://localhost:8025`; abre el correo dirigido a la dirección que muestra el script | Correo, destinatario correcto, código de seis cifras y texto de vencimiento en diez minutos. Toma esta captura antes de continuar. |
| 05 | Terminal: F05–F06 | OTP incorrecto 400, correcto 201 y reutilización 400. |
| 06 | Terminal: F07–F08 | Contraseña incorrecta 401, login correcto 201, Bearer, `30m` y duración de 1800 segundos. El token permanece oculto. |
| 07 | Terminal: F09–F16 | Perfil sin token 401, perfil válido 200 con LECTOR, token inválido 401, ruta administrativa 403 y Persona/Rol/UsuarioRol con 401 o 403. Puede dividirse en dos imágenes. |
| 08 | Terminal: consultas SQL F17 | Relación Persona–Usuario–LECTOR, correo verificado `t`, longitud del hash 64, intentos 1 y usado `t`. |
| 09 | Terminal: F18 | Asignación adicional ADMINISTRADOR; login 201 y acceso 200 a las rutas administrativas. |
| 10 | Terminal: CRUD como administrador | Crear 201, consultar/actualizar/eliminar 200 y consultar el recurso eliminado 404 para Persona y Rol. |
| 11 | Terminal: reenvío | `/auth/reenviar` 201, código anterior rechazado y código nuevo aceptado. |

El script lee el OTP desde Mailpit y ejecuta la promoción administrativa mediante SQL local autorizado, igual que la tarea. No envía correos a Internet. No imprime JWT, contraseñas ni hashes completos. Mantiene las cuentas de demostración y limpia los recursos temporales del CRUD.

## Captura 12: pruebas OTP e integración HTTP

Al terminar la demo, detén el backend con `Ctrl + C` en la terminal 1. En la terminal 2:

```bash
bash scripts/lab04/verificar.sh auth
```

Captura las cuatro unitarias OTP aprobadas y las ocho pruebas I01–I08 aprobadas. Hay una cuarta unitaria adicional a las tres de la guía, para formatos inválidos. I03 provoca deliberadamente un error de PostgreSQL para verificar rollback; el mensaje `fallo controlado para rollback` es esperado. El resumen final debe mostrar ocho pruebas aprobadas.

## Captura 13: cobertura del backend

```bash
bash scripts/lab04/verificar.sh unitarias
```

Captura `All files` con 100 % en sentencias, ramas, funciones y líneas, y el resumen de pruebas aprobadas. El aviso de SMTP no disponible pertenece a una prueba que simula ese fallo.

## Captura 14: regresión de Persona y Rol

```bash
bash scripts/lab04/verificar.sh regresion
```

Captura las unitarias de Persona y Rol y las dos suites de integración aprobadas. Estas últimas contienen 13 casos y usan `biblioteca_test_db` en el puerto 5435; no apuntan a la base de desarrollo ni a `biblioteca_test` de autenticación.

## Captura 15: GitHub Actions, integración y versión estable

Entra a `https://github.com/Ypz22/Sureno_persona/actions`. Abre la ejecución de `main` correspondiente al Laboratorio 04 y captura `validar-backend`, `integracion-postgresql`, `integrar-auth` y `tercera-version-estable` en verde. Abre los dos PR de integración y captura su estado `Merged`.

Para fotografiar la versión en terminal:

```bash
git fetch origin --tags
git show --no-patch --format=fuller v0.3.0
git ls-remote --tags origin 'refs/tags/v0.3.0*'
```

El flujo de este repositorio es `jefferson-dev → pruebas-yepez → main`, equivalente a desarrollo → pruebas → master en el documento. `v0.3.0` es el nombre exacto pedido para la tercera versión; se conservan los tags anteriores `v1.0.0` y `v2.0.0`.

## Texto sugerido para explicar las evidencias

“Se verificó el registro integrado y transaccional, la validación de correo por OTP, la autenticación JWT de 30 minutos y la autorización por roles. Las peticiones sin token devolvieron 401; las cuentas LECTOR recibieron 403 en los recursos administrativos; una cuenta promovida localmente a ADMINISTRADOR obtuvo acceso. Se comprobó la persistencia sin almacenar el OTP en texto plano y se ejecutaron las pruebas automatizadas, la regresión y el pipeline de integración continua.”
