import { DatosInvalidos } from './validaciones.js';

// Errores de Oracle (RAISE_APPLICATION_ERROR) traducidos para el usuario.
const ERRORES_ORACLE = {
  20001: [422, 'La licencia del conductor es inválida o está vencida.'],
  20002: [422, 'La hora de entrada debe ser anterior a la de salida.'],
  20003: [409, 'El bus ya tiene un recorrido en ese horario.'],
  20004: [422, 'El bus tiene la mantención vencida o no existe.'],
  20005: [404, 'No se encontró un conductor con licencia para ese RUT.'],
  20006: [409, 'Ya existe un registro con ese ID. Vuelve a intentarlo.'],
};

export function traducirError(err) {
  if (err instanceof DatosInvalidos) return { status: 400, mensaje: err.message, errores: err.errores };
  if (['MongoServerSelectionError', 'MongoNetworkError'].includes(err?.name)) {
    return { status: 503, mensaje: 'No hay conexión con MongoDB. Revisa que esté encendido.' };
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
