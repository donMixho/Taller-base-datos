import { test } from 'node:test';
import assert from 'node:assert/strict';
import { iniciarSesion } from '../src/services/auth.js';
import { crearRepoMemoria } from '../src/services/usuarios.memoria.js';
import { crearToken, leerToken, cerrarSesion, DURACION_MS } from '../src/services/sesion.js';
import { traducirError } from '../src/services/errores.js';

process.env.SESSION_SECRET ??= 'secreto-de-prueba-con-mas-de-32-caracteres';

const nuevo = () => crearRepoMemoria('u', 'clave-de-prueba');
const estado = async (repo, clave) => (await iniciarSesion(repo, 'u', clave)).estado;

test('bloquea al tercer intento, incluso con la clave correcta después', async () => {
  const repo = nuevo();
  assert.equal(await estado(repo, 'x'), 'invalido');
  assert.equal(await estado(repo, 'x'), 'invalido');
  assert.equal(await estado(repo, 'x'), 'bloqueado');
  assert.equal(await estado(repo, 'clave-de-prueba'), 'bloqueado');
});

test('un inicio correcto reinicia el contador', async () => {
  const repo = nuevo();
  await estado(repo, 'x');
  await estado(repo, 'x');
  assert.equal(await estado(repo, 'clave-de-prueba'), 'ok');
  assert.equal(await estado(repo, 'x'), 'invalido');
});

test('la sesión rechaza firmas alteradas y vencidas', () => {
  const token = crearToken('u', 0);
  assert.equal(leerToken(token, 1).usuario, 'u');
  assert.equal(leerToken(`${token}x`, 1), null);
  assert.equal(leerToken(token, DURACION_MS + 1), null);
});

test('logout invalida el token aunque la cookie siga copiada', () => {
  const token = crearToken('u', 0);
  assert.equal(leerToken(token, 1).usuario, 'u');
  cerrarSesion(token, 1);
  assert.equal(leerToken(token, 2), null);
});

test('traduce errores de Oracle', () => {
  assert.equal(traducirError({ errorNum: 20003 }).status, 409);
  assert.match(traducirError({ errorNum: 20002, message: 'ORA-20002: RN-002: mantencion vencida' }).mensaje, /mantención/);
  assert.match(traducirError({ errorNum: 20002, message: 'ORA-20002: La hora de entrada' }).mensaje, /hora/);
  assert.equal(traducirError(new Error('otro')).status, 500);
});
