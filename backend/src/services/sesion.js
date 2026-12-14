// Sesión sin estado: "datos.firma" con HMAC, guardada en una cookie httpOnly.
// Los tokens cerrados con logout se recuerdan hasta que vencen (lista en memoria).
import { createHmac, timingSafeEqual } from 'node:crypto';

export const DURACION_MS = 8 * 60 * 60 * 1000;
export const LARGO_MINIMO_SECRETO = 32;

// Se lee al usarse, no al importar el módulo: server.js valida que exista al arrancar.
const secreto = () => {
  const valor = process.env.SESSION_SECRET;
  if (!valor || valor.length < LARGO_MINIMO_SECRETO) throw new Error('Falta SESSION_SECRET en .env');
  return valor;
};

const firmar = (datos) => createHmac('sha256', secreto()).update(datos).digest('base64url');

const revocados = new Map(); // token -> vencimiento (ms)

export function crearToken(usuario, ahora = Date.now()) {
  const datos = Buffer.from(JSON.stringify({ usuario, exp: ahora + DURACION_MS })).toString('base64url');
  return `${datos}.${firmar(datos)}`;
}

export function leerToken(token, ahora = Date.now()) {
  const [datos, firma] = (token || '').split('.');
  if (!datos || !firma || revocados.has(token)) return null;
  const a = Buffer.from(firma);
  const b = Buffer.from(firmar(datos));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  const sesion = JSON.parse(Buffer.from(datos, 'base64url'));
  return sesion.exp > ahora ? sesion : null;
}

// Logout: el token deja de servir aunque alguien haya copiado la cookie.
export function cerrarSesion(token, ahora = Date.now()) {
  for (const [t, exp] of revocados) if (exp <= ahora) revocados.delete(t);
  const sesion = leerToken(token, ahora);
  if (sesion) revocados.set(token, sesion.exp);
}
