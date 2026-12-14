import { DatosInvalidos } from './validaciones.js';

// Errores de Oracle (RAISE_APPLICATION_ERROR) traducidos para el usuario.
const ERRORES_ORACLE = {
  20001: [422, 'La licencia del conductor es inválida o está vencida.'],
  20002: [422, 'La hora de entrada debe ser anterior a la de salida.'],
  20003: [409, 'El bus ya tiene un recorrido en ese horario.'],
  20004: [422, 'El terminal opera entre las 05:00 y las 23:55.'],
  20005: [422, 'El horario indicado no existe.'],
  20006: [409, 'Ya existe un registro con ese ID. Vuelve a intentarlo.'],
  20007: [422, 'No se puede registrar un conductor con la licencia vencida.'],
  20008: [409, 'Ya existe un conductor con ese RUT.'],
  20009: [409, 'Ya existe un recorrido hacia ese destino.'],
  2292: [409, 'Ese destino ya tiene salidas registradas: no se puede borrar.'],
  942: [503, 'Falta una tabla en Oracle. Ejecuta los scripts de database/oracle en orden.'],
  4063: [503, 'Un package de Oracle tiene errores. Recompílalo en SQL Developer.'],
  6550: [503, 'Falta un package en Oracle. Ejecuta los scripts de database/oracle en orden.'],
  1400: [422, 'Oracle pide un dato obligatorio que el formulario no envía.'],
};

export function traducirError(err) {
  if (err instanceof DatosInvalidos) return { status: 400, mensaje: err.message, errores: err.errores };
  if (err?.message?.startsWith('NJS-') || err?.errorNum === 12541 || err?.errorNum === 12514) {
    return { status: 503, mensaje: 'No hay conexión con Oracle. Revisa que oracle-docker esté encendido.' };
  }
  if (['MongoServerSelectionError', 'MongoNetworkError'].includes(err?.name)) {
    return { status: 503, mensaje: 'No hay conexión con MongoDB. Revisa que esté encendido.' };
  }
  // -20002 cubre dos reglas (Parcial 2): mantención del bus (RN-002) y orden de las horas.
  if (err?.errorNum === 20002 && err.message?.includes('RN-002')) {
    return { status: 422, mensaje: 'El bus tiene la mantención vencida o no existe.', codigo: 'ORA-20002' };
  }
  const conocido = ERRORES_ORACLE[err?.errorNum];
  if (conocido) return { status: conocido[0], mensaje: conocido[1], codigo: `ORA-${err.errorNum}` };
  return { status: 500, mensaje: 'Error interno. Revisa la consola del servidor.' };
}

export function manejarError(err, req, res, next) {
  if (res.headersSent) return next(err);
  if (err.type === 'entity.parse.failed') return res.status(400).json({ mensaje: 'JSON inválido.' });
  const { status, ...cuerpo } = traducirError(err);
  if (status === 500) console.error(err);
  res.status(status).json(cuerpo);
}
