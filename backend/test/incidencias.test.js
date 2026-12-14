import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validarDatos } from '../src/services/incidencias.js';
import { DatosInvalidos } from '../src/services/validaciones.js';

const base = { patente: ' abcd12 ', descripcion: 'Falla en ruta' };

test('normaliza y guarda solo los campos del tipo', () => {
  const d = validarDatos({ ...base, detalle: { minutos: '15', extra: 1 } }, 'atraso');
  assert.equal(d.patente, 'ABCD12');
  assert.equal(d.estado, 'abierta');
  assert.deepEqual(d.detalle, { minutos: 15 });
});

test('rechaza tipos desconocidos y campos faltantes', () => {
  assert.throws(() => validarDatos(base, 'constructor'), DatosInvalidos);
  assert.throws(() => validarDatos(base, 'falla_mecanica'), DatosInvalidos);
  assert.throws(() => validarDatos({ ...base, detalle: { minutos: '' } }, 'atraso'), DatosInvalidos);
  assert.throws(() => validarDatos({ ...base, patente: { $ne: '' } }, 'otro'), DatosInvalidos);
});
