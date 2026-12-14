import { test } from 'node:test';
import assert from 'node:assert/strict';
import { filtrar, SIN_FILTROS } from '../src/services/filtros.js';

const lista = [
  { conductor: 'Sebastián Vargas', patente: 'HJKL10', destino: 'Fresia', fecha: '2026-09-14', entrada: '08:00', salida: '08:10' },
  { conductor: 'Ana Soto', patente: 'HJKL11', destino: 'Ancud', fecha: '2026-09-15', entrada: '20:05', salida: '20:15' },
];
const con = (cambios) => filtrar(lista, { ...SIN_FILTROS, ...cambios }).map((r) => r.patente);

test('busca por nombre sin importar tildes, y por fecha', () => {
  assert.deepEqual(con({ texto: 'sebastian' }), ['HJKL10']);
  assert.deepEqual(con({ fecha: '2026-09-15' }), ['HJKL11']);
});

test('franja horaria: presente en el terminal, entrada o salida', () => {
  assert.deepEqual(con({ desde: '08:05', hasta: '08:07' }), ['HJKL10']);
  assert.deepEqual(con({ modo: 'entrada', desde: '08:05' }), ['HJKL11']);
  assert.deepEqual(con({ modo: 'salida', hasta: '09:00' }), ['HJKL10']);
});
