import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const derivar = promisify(scrypt);

export async function hashear(clave) {
  const sal = randomBytes(16);
  const hash = await derivar(clave, sal, 32);
  return `${sal.toString('hex')}:${hash.toString('hex')}`;
}

export async function verificar(clave, guardado) {
  const [sal, hash] = guardado.split(':');
  const calculado = await derivar(clave, Buffer.from(sal, 'hex'), 32);
  return timingSafeEqual(calculado, Buffer.from(hash, 'hex'));
}
