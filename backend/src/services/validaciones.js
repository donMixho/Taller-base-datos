// Excepción propia del backend y validadores de formato. manejarError la convierte en un 400.
export class DatosInvalidos extends Error {
  constructor(mensaje, errores) {
    super(mensaje);
    this.name = 'DatosInvalidos';
    this.errores = errores; // { campo: mensaje }, opcional
  }
}

// Dígito verificador del RUT (módulo 11).
export function digitoVerificador(cuerpo) {
  let suma = 0;
  let factor = 2;
  for (const d of [...cuerpo].reverse()) {
    suma += Number(d) * factor;
    factor = factor === 7 ? 2 : factor + 1;
  }
  const resto = 11 - (suma % 11);
  return resto === 11 ? '0' : resto === 10 ? 'K' : String(resto);
}

// Texto libre: sin espacios repetidos y con mayúscula inicial. Respeta los saltos de línea.
export const formatearFrase = (texto) =>
  texto.trim().replace(/[^\S\n]+/g, ' ').replace(/^\p{L}/u, (l) => l.toLocaleUpperCase('es'));

// Acepta 12.345.678-5 o 12345678-5. Devuelve 12345678-5.
export function validarRut(valor) {
  const rut = typeof valor === 'string' ? valor.trim().toUpperCase() : '';
  const partes = /^(\d{1,2}\.\d{3}\.\d{3}|\d{7,8})-([\dK])$/.exec(rut);
  if (!partes) throw new DatosInvalidos('El RUT debe tener el formato 12.345.678-5.');
  const cuerpo = partes[1].replaceAll('.', '');
  if (digitoVerificador(cuerpo) !== partes[2]) {
    throw new DatosInvalidos('El RUT no es válido: revisa el dígito verificador.');
  }
  return `${cuerpo}-${partes[2]}`;
}

// Patente chilena: AB1234 (antigua) o BCDF12 (actual), con o sin guiones. Devuelve sin separadores.
export function validarPatente(valor) {
  const patente = typeof valor === 'string' ? valor.toUpperCase().replace(/[\s.·-]/g, '') : '';
  if (!/^([A-Z]{2}\d{4}|[A-Z]{4}\d{2})$/.test(patente)) {
    throw new DatosInvalidos('La patente debe ser como BCDF12 o AB1234.');
  }
  return patente;
}

export function validarId(valor) {
  if (!/^[1-9]\d{0,8}$/.test(String(valor ?? '').trim())) {
    throw new DatosInvalidos('Debe ser un número entero mayor que 0.');
  }
  return Number(valor);
}

// Una mayúscula después de cada espacio (o guion): "juan pérez" -> "Juan Pérez".
export function validarNombre(valor) {
  const nombre = typeof valor === 'string' ? valor.trim().replace(/\s+/g, ' ') : '';
  if (nombre.length > 80 || !/^\p{L}+([ '-]\p{L}+)+$/u.test(nombre)) {
    throw new DatosInvalidos('Escribe nombre y apellido, solo con letras.');
  }
  return nombre.toLocaleLowerCase('es').replace(/(^|[ '-])\p{L}/gu, (l) => l.toLocaleUpperCase('es'));
}

export function validarCorreo(valor) {
  const correo = typeof valor === 'string' ? valor.trim().toLowerCase() : '';
  if (correo.length > 100 || !/^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(correo)) {
    throw new DatosInvalidos('El correo debe ser como nombre@dominio.cl.');
  }
  return correo;
}

// Revisa todos los campos y junta los errores, para mostrarlos de una vez.
function validarCampos(reglas, cuerpo) {
  const datos = {};
  const errores = {};
  for (const [campo, validar] of Object.entries(reglas)) {
    try {
      datos[campo] = validar(cuerpo?.[campo]);
    } catch (e) {
      if (!(e instanceof DatosInvalidos)) throw e;
      errores[campo] = e.message;
    }
  }
  if (Object.keys(errores).length) throw new DatosInvalidos('Revisa los campos marcados.', errores);
  return datos;
}

function validarFecha(valor) {
  const fecha = typeof valor === 'string' ? valor : '';
  const d = new Date(`${fecha}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== fecha) {
    throw new DatosInvalidos('Elige una fecha válida.');
  }
  return fecha;
}

// Los horarios del terminal van de 5 en 5 minutos.
function validarHora(valor) {
  if (!/^([01]\d|2[0-3]):[0-5][05]$/.test(valor ?? '')) {
    throw new DatosInvalidos('Usa una hora en tramos de 5 minutos.');
  }
  return valor;
}

// El RUT se elige de la lista de Oracle: solo se revisa el formato, no el dígito verificador.
function validarRutRegistrado(valor) {
  if (!/^\d{7,8}-[\dK]$/.test(valor ?? '')) throw new DatosInvalidos('Elige un conductor.');
  return valor;
}

export function validarSalida(cuerpo) {
  const datos = validarCampos(
    {
      fecha: validarFecha, patente: validarPatente, rutConductor: validarRutRegistrado, idRecorrido: validarId,
      andenEntrada: validarId, andenSalida: validarId, horaEntrada: validarHora, horaSalida: validarHora,
    },
    cuerpo,
  );
  if (datos.horaEntrada >= datos.horaSalida) {
    throw new DatosInvalidos('Revisa los campos marcados.', { horaSalida: 'Debe ser posterior a la entrada.' });
  }
  return datos;
}

// Nombres o apellido sueltos ("María José", "De La Fuente"): solo letras, máx. 40.
function validarPalabras(valor) {
  const texto = typeof valor === 'string' ? valor.trim().replace(/\s+/g, ' ') : '';
  if (texto.length > 40 || !/^\p{L}+([ '-]\p{L}+)*$/u.test(texto)) {
    throw new DatosInvalidos('Solo letras, hasta 40 caracteres.');
  }
  return texto.toLocaleLowerCase('es').replace(/(^|[ '-])\p{L}/gu, (l) => l.toLocaleUpperCase('es'));
}

// La licencia profesional debe estar vigente para poder asignarle salidas.
function validarVencimiento(valor) {
  const fecha = validarFecha(valor);
  if (fecha < new Date().toLocaleDateString('en-CA')) {
    throw new DatosInvalidos('La licencia está vencida: no se puede registrar.');
  }
  return fecha;
}

// Coincide con las columnas de DATOS_CONDUCTOR y LICENCIAS_CONDUCTOR en Oracle.
export const validarConductor = (cuerpo) =>
  validarCampos(
    { rut: validarRut, nombres: validarPalabras, apellido: validarPalabras, venceLicencia: validarVencimiento },
    cuerpo,
  );

// "|" separa las paradas en las direcciones de Google Maps, por eso no se permite.
function validarLugar(valor) {
  const lugar = typeof valor === 'string' ? valor.trim().replace(/\s+/g, ' ') : '';
  if (lugar.length < 2 || lugar.length > 120 || lugar.includes('|')) {
    throw new DatosInvalidos('Escribe un lugar o una dirección.');
  }
  return lugar.replace(/(^| )\p{L}/gu, (l) => l.toLocaleUpperCase('es'));
}

export const MAX_PARADAS = 9; // máximo que admite un enlace de Google Maps en computador

export function validarRuta(cuerpo) {
  const paradas = cuerpo?.paradas ?? [];
  if (!Array.isArray(paradas) || paradas.length > MAX_PARADAS) {
    throw new DatosInvalidos(`Puedes agregar hasta ${MAX_PARADAS} paradas.`);
  }
  return {
    ...validarCampos({ origen: validarLugar, destino: validarLugar }, cuerpo),
    paradas: paradas.map(validarLugar),
  };
}
