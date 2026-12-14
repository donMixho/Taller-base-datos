import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatoRut, formatoNombre } from '../src/services/formato.js';

test('el RUT solo admite K como dígito verificador', () => {
  assert.equal(formatoRut('123456785'), '12.345.678-5');
  assert.equal(formatoRut('1000005k'), '1.000.005-K');
  assert.equal(formatoRut('12k34abc5'), '1.234-5');
  assert.equal(formatoRut('k'), '');
});

test('mayúscula después de cada espacio', () => {
  assert.equal(formatoNombre('maría  josé 2 ñandú'), 'María José Ñandú');
});
