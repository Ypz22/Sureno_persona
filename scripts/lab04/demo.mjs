import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('../../', import.meta.url));
const base = 'http://localhost:3000';
const mailpit = 'http://localhost:8025';
const pausa = process.argv.includes('--pausa');
const terminal = pausa ? createInterface({ input: process.stdin, output: process.stdout }) : null;
const marca = randomUUID().slice(0, 8);
const usuario = `lector_${marca}`;
const correo = `ana.${marca}@example.test`;
const datos = { nombres: 'Ana', apellidos: 'Lab04', identificacion: `L04-${marca}`,
  correo, username: usuario, password: 'ClaveSegura2026!' };
const credenciales = { username: usuario, password: datos.password };

async function http(caso, metodo, ruta, esperado, cuerpo, token) {
  const respuesta = await fetch(`${base}${ruta}`, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    ...(cuerpo ? { body: JSON.stringify(cuerpo) } : {}),
  });
  const texto = await respuesta.text();
  let json;
  try { json = JSON.parse(texto); } catch { json = texto; }
  console.log(`${caso}: ${metodo} ${ruta} -> HTTP ${respuesta.status} (esperado ${esperado})`);
  assert.equal(respuesta.status, esperado, `${caso}: ${texto}`);
  return json;
}

function sql(consulta, tabla = false) {
  const resultado = spawnSync('docker', ['compose', 'exec', '-T', 'postgres', 'psql',
    '-U', 'biblioteca', '-d', 'biblioteca_db', '-v', 'ON_ERROR_STOP=1',
    ...(tabla ? [] : ['-tA']), '-c', consulta], { cwd: raiz, encoding: 'utf8' });
  assert.equal(resultado.status, 0, resultado.stderr);
  if (tabla) console.log(resultado.stdout.trim());
  return resultado.stdout.trim();
}

async function codigoPara(destino) {
  for (let intento = 0; intento < 20; intento++) {
    const lista = await (await fetch(`${mailpit}/api/v1/messages`)).json();
    const mensaje = lista.messages.find(m => m.To.some(to => to.Address === destino));
    if (mensaje) {
      const detalle = await (await fetch(`${mailpit}/api/v1/message/${mensaje.ID}`)).json();
      const codigo = detalle.Text.match(/Código: (\d{6})/u)?.[1];
      assert.ok(codigo, 'El correo debe contener un OTP de seis cifras');
      return codigo;
    }
    await new Promise(resolve => setTimeout(resolve, 300));
  }
  throw new Error(`No llego el correo para ${destino}; revisar SMTP y Mailpit.`);
}

async function foto(numero, descripcion) {
  console.log(`\nCAPTURA ${numero}: ${descripcion}`);
  if (terminal) await terminal.question('Toma la captura y pulsa Enter para continuar... ');
}

try {
  console.log(`Demostracion Lab04 | ${new Date().toISOString()}\nUsuario: ${usuario}\nCorreo: ${correo}\n`);
  const registro = await http('F01', 'POST', '/auth/registro', 201, datos);
  assert.equal(registro.correo_enviado, true);
  console.log('Persona, Usuario y rol LECTOR creados; correo_enviado=true');
  await http('F02', 'POST', '/auth/registro', 409, datos);
  await http('F03', 'POST', '/auth/login', 401, credenciales);
  await foto('03', 'Registro 201, duplicado 409 y login previo 401');
  const codigo = await codigoPara(correo);
  console.log(`F04: Mailpit contiene el OTP de seis cifras para ${correo}. Abre ${mailpit}`);
  await foto('04', 'Correo en Mailpit: destinatario, seis cifras y vencimiento');

  const incorrecto = codigo === '999999' ? '999998' : '999999';
  await http('F05', 'POST', '/auth/verificar', 400, { username: usuario, codigo: incorrecto });
  await http('F06', 'POST', '/auth/verificar', 201, { username: usuario, codigo });
  await http('F06 reutilizacion', 'POST', '/auth/verificar', 400, { username: usuario, codigo });
  await foto('05', 'OTP incorrecto 400, valido 201 y reutilizado 400');

  await http('F07', 'POST', '/auth/login', 401, { ...credenciales, password: 'Incorrecta2026' });
  const sesion = await http('F08', 'POST', '/auth/login', 201, credenciales);
  assert.equal(sesion.token_type, 'Bearer');
  assert.equal(sesion.expires_in, '30m');
  const payload = JSON.parse(Buffer.from(sesion.access_token.split('.')[1], 'base64url').toString());
  assert.equal(payload.exp - payload.iat, 1800);
  console.log('access_token: [OCULTO]; token_type: Bearer; expires_in: 30m; duracion JWT: 1800 segundos');
  await foto('06', 'Login incorrecto y correcto; metadatos JWT sin mostrar el token');

  await http('F09', 'GET', '/auth/perfil', 401);
  const perfil = await http('F10', 'GET', '/auth/perfil', 200, undefined, sesion.access_token);
  assert.deepEqual(perfil.roles, ['LECTOR']);
  console.log(JSON.stringify(perfil, null, 2));
  await http('F11', 'GET', '/auth/perfil', 401, undefined, 'token.invalido.falso');
  await http('F12', 'GET', '/auth/admin/usuarios', 403, undefined, sesion.access_token);
  for (const ruta of ['/persona', '/rol', '/usuario-rol']) {
    await http('F13-F16', 'GET', ruta, 401);
    await http('F13-F16', 'GET', ruta, 403, undefined, sesion.access_token);
  }
  await foto('07', 'Perfil y permisos de LECTOR; CRUD sin token 401 y con LECTOR 403');

  sql(`SELECT u.username,p.identificacion,r.nombre,u.correo_verificado
    FROM usuario u JOIN persona p USING(id_persona) JOIN usuario_rol ur USING(id_usuario)
    JOIN rol r USING(id_rol) WHERE u.username='${usuario}';`, true);
  sql(`SELECT length(v.codigo_hash) AS longitud_resumen,v.intentos,v.usado
    FROM verificacion_usuario v JOIN usuario u USING(id_usuario)
    WHERE u.username='${usuario}' ORDER BY v.fecha_creacion DESC;`, true);
  assert.equal(sql(`SELECT correo_verificado FROM usuario WHERE username='${usuario}'`), 't');
  assert.equal(sql(`SELECT length(v.codigo_hash)||','||v.intentos||','||v.usado
    FROM verificacion_usuario v JOIN usuario u USING(id_usuario) WHERE u.username='${usuario}'`), '64,1,true');
  await foto('08', 'Persistencia F17: relacion LECTOR, correo verificado, hash 64, intentos 1 y usado true');

  const promocion = spawnSync('bash', ['scripts/lab04/promover-admin.sh', usuario], { cwd: raiz, encoding: 'utf8' });
  assert.equal(promocion.status, 0, promocion.stderr);
  console.log(promocion.stdout.trim());
  const admin = await http('F18 login', 'POST', '/auth/login', 201, credenciales);
  for (const ruta of ['/auth/admin/usuarios', '/persona', '/rol', '/usuario-rol']) {
    await http('F18', 'GET', ruta, 200, undefined, admin.access_token);
  }
  await foto('09', 'Promocion local a ADMINISTRADOR y acceso 200');

  const persona = await http('CRUD Persona crear', 'POST', '/persona', 201,
    { nombres: 'CRUD', apellidos: 'Lab04', identificacion: `QA-${marca}`, correo: `qa.${marca}@example.test` }, admin.access_token);
  const rol = await http('CRUD Rol crear', 'POST', '/rol', 201, { nombre: `QA_${marca}` }, admin.access_token);
  for (const [ruta, id, cambios] of [
    ['/persona', persona.id_persona, { telefono: '0991234567' }],
    ['/rol', rol.id_rol, { descripcion: 'Actualizado por administrador' }],
  ]) {
    await http('CRUD consultar', 'GET', `${ruta}/${id}`, 200, undefined, admin.access_token);
    await http('CRUD actualizar', 'PATCH', `${ruta}/${id}`, 200, cambios, admin.access_token);
    await http('CRUD eliminar', 'DELETE', `${ruta}/${id}`, 200, undefined, admin.access_token);
    await http('CRUD inexistente', 'GET', `${ruta}/${id}`, 404, undefined, admin.access_token);
  }
  await foto('10', 'CRUD completo de Persona y Rol como ADMINISTRADOR');

  const otro = { ...datos, username: `reenvio_${marca}`, identificacion: `RE-${marca}`, correo: `reenvio.${marca}@example.test` };
  await http('Reenvio registro', 'POST', '/auth/registro', 201, otro);
  const anterior = await codigoPara(otro.correo);
  await http('Reenvio', 'POST', '/auth/reenviar', 201, { username: otro.username });
  // La marca de tiempo puede coincidir; se espera a que Mailpit exponga el segundo correo.
  let nuevo;
  for (let intento = 0; intento < 20; intento++) {
    const lista = await (await fetch(`${mailpit}/api/v1/messages`)).json();
    if (lista.messages.filter(m => m.To.some(to => to.Address === otro.correo)).length >= 2) {
      nuevo = await codigoPara(otro.correo);
      break;
    }
    await new Promise(resolve => setTimeout(resolve, 300));
  }
  assert.ok(nuevo, 'Debe llegar el correo de reenvio');
  if (anterior !== nuevo) await http('OTP anterior invalidado', 'POST', '/auth/verificar', 400, { username: otro.username, codigo: anterior });
  await http('OTP nuevo', 'POST', '/auth/verificar', 201, { username: otro.username, codigo: nuevo });
  await foto('11', 'Reenvio 201 e invalidacion del codigo anterior');
  console.log(`\nRESULTADO: F01-F18, CRUD administrativo y reenvio APROBADOS.\nUsuario de evidencia: ${usuario}`);
} catch (error) {
  console.error(`\nDEMO FALLIDA: ${error.message}`);
  process.exitCode = 1;
} finally {
  terminal?.close();
}
