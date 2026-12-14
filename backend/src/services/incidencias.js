// Reglas del documento "incidencia". No depende de MongoDB, así se puede probar sola.
import { DatosInvalidos, formatearFrase, validarPatente } from './validaciones.js';

export const ESTADOS = ['abierta', 'cerrada'];

// Cada tipo guarda campos distintos en "detalle": por eso conviene un modelo de documentos.
export const TIPOS = {
  falla_mecanica: { componente: 'texto' },
  atraso: { minutos: 'entero' },
  accidente: { lugar: 'texto', lesionados: 'entero' },
  otro: {},
};

function texto(valor, campo, max = 500) {
  if (typeof valor !== 'string' || !valor.trim() || valor.length > max) {
    throw new DatosInvalidos(`Revisa el campo "${campo}".`);
  }
  return formatearFrase(valor);
}

function entero(valor, campo) {
  const n = typeof valor === 'string' && valor.trim() === '' ? NaN : Number(valor);
  if (!Number.isInteger(n) || n < 0) throw new DatosInvalidos(`"${campo}" debe ser un número entero, 0 o más.`);
  return n;
}

function detalleDe(tipo, detalle = {}) {
  return Object.fromEntries(
    Object.entries(TIPOS[tipo]).map(([campo, clase]) => [
      campo,
      clase === 'entero' ? entero(detalle?.[campo], campo) : texto(detalle?.[campo], campo, 120),
    ]),
  );
}

// El tipo no cambia después de crear la incidencia.
export function validarDatos(cuerpo, tipo) {
  if (!Object.hasOwn(TIPOS, tipo)) throw new DatosInvalidos('Elige un tipo de incidencia.');
  const estado = cuerpo?.estado ?? 'abierta';
  if (!ESTADOS.includes(estado)) throw new DatosInvalidos('Estado no válido.');
  return {
    patente: validarPatente(cuerpo?.patente),
    descripcion: texto(cuerpo?.descripcion, 'descripción'),
    estado,
    detalle: detalleDe(tipo, cuerpo?.detalle),
  };
}

export const validarSeguimiento = (cuerpo) => texto(cuerpo?.texto, 'seguimiento');
