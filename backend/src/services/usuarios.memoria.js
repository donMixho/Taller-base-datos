// Solo desarrollo. Imita lo que harán la tabla de usuarios y el trigger de bloqueo.
// El contador se pierde al reiniciar el servidor.
import { hashear } from './password.js';

const MAX_INTENTOS = 3;

export function crearRepoMemoria(nombreDev, claveDev) {
  const listo = hashear(claveDev).then((hash) => ({ nombre: nombreDev, hash, intentos: 0, bloqueado: false }));
  const obtener = async (nombre) => (nombre === nombreDev ? listo : null);

  return {
    async buscar(nombre) {
      const u = await obtener(nombre);
      return u && { ...u };
    },
    async registrarFallo(nombre) {
      const u = await obtener(nombre);
      u.intentos += 1;
      u.bloqueado = u.intentos >= MAX_INTENTOS;
    },
    async reiniciarIntentos(nombre) {
      (await obtener(nombre)).intentos = 0;
    },
  };
}
