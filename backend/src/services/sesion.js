// Sesión sin estado: "datos.firma" con HMAC, guardada en una cookie httpOnly.
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const secreto = process.env.SESSION_SECRET || randomBytes(32).toString('hex');
export const DURACION_MS = 8 * 60 * 60 * 1000;

const firmar = (datos) => createHmac('sha256', secreto).update(datos).digest('base64url');

export function crearToken(usuario, ahora = Date.now()) {
  const datos = Buffer.from(JSON.stringify({ usuario, exp: ahora + DURACION_MS })).toString('base64url');
  return `${datos}.${firmar(datos)}`;
}

export function leerToken(token, ahora = Date.now()) {
  const [datos, firma] = (token || '').split('.');
  if (!datos || !firma) return null;
  const a = Buffer.from(firma);
  const b = Buffer.from(firmar(datos));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  const sesion = JSON.parse(Buffer.from(datos, 'base64url'));
  return sesion.exp > ahora ? sesion : null;
}
