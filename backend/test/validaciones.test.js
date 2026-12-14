import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validarRut, validarPatente, validarId, validarSalida, validarConductor, validarRuta, formatearFrase, DatosInvalidos } from '../src/services/validaciones.js';

test('RUT: acepta con o sin puntos y revisa el dígito verificador', () => {
  assert.equal(validarRut('12.345.678-5'), '12345678-5');
  assert.equal(validarRut('11111111-1'), '11111111-1');
  assert.equal(validarRut('1000005-k'), '1000005-K');
  for (const malo of ['12345678-9', '123456785', '12.345678-5', '', undefined]) {
    assert.throws(() => validarRut(malo), DatosInvalidos, String(malo));
  }
});

test('patente e ID', () => {
  assert.equal(validarPatente('bc-df-12'), 'BCDF12');
  assert.equal(validarPatente('AB 1234'), 'AB1234');
  assert.throws(() => validarPatente('ABC123X'), DatosInvalidos);
  assert.equal(validarId('7'), 7);
  for (const malo of ['0', '-1', '1.5', 'x', '']) assert.throws(() => validarId(malo), DatosInvalidos);
});

test('la salida informa todos los campos malos a la vez', () => {
  const salida = {
    fecha: '2026-09-14', patente: 'HJKL10', rutConductor: '11111111-1', idRecorrido: '3',
    andenEntrada: '1', andenSalida: '2', horaEntrada: '08:00', horaSalida: '08:10',
  };
  assert.throws(
    () => validarSalida({ ...salida, patente: 'x', rutConductor: 'y' }),
    (e) => Object.keys(e.errores).join() === 'patente,rutConductor',
  );
  assert.equal(validarSalida(salida).idRecorrido, 3);
  for (const malo of [{ horaSalida: '08:00' }, { horaEntrada: '08:03' }, { fecha: '2026-02-30' }]) {
    assert.throws(() => validarSalida({ ...salida, ...malo }), DatosInvalidos, JSON.stringify(malo));
  }
});

test('nombre con mayúscula después de cada espacio y correo en minúsculas', () => {
  const c = validarConductor({ rut: '11.111.111-1', nombre: '  juan  pÉREZ soto ', correo: 'Juan@Correo.CL' });
  assert.deepEqual(c, { rut: '11111111-1', nombre: 'Juan Pérez Soto', correo: 'juan@correo.cl' });
  assert.throws(
    () => validarConductor({ rut: '11111111-1', nombre: 'Juan2', correo: 'a@b' }),
    (e) => Object.keys(e.errores).join() === 'nombre,correo',
  );
});

test('ruta: exige origen y destino y limita las paradas', () => {
  const ruta = validarRuta({ origen: 'Puerto Montt', destino: 'Osorno', paradas: ['Frutillar'] });
  assert.deepEqual(ruta.paradas, ['Frutillar']);
  assert.throws(() => validarRuta({ origen: 'Puerto Montt' }), DatosInvalidos);
  assert.throws(() => validarRuta({ origen: 'ab', destino: 'cd', paradas: Array(10).fill('xx') }), DatosInvalidos);
  assert.throws(() => validarRuta({ origen: 'ab', destino: 'cd', paradas: ['a|b'] }), DatosInvalidos);
});

test('texto libre: espacios y mayúscula inicial; lugares con mayúscula por palabra', () => {
  assert.equal(formatearFrase('  ruido   al frenar '), 'Ruido al frenar');
  assert.equal(validarRuta({ origen: 'puerto montt', destino: 'ruta 5 sur' }).destino, 'Ruta 5 Sur');
});
