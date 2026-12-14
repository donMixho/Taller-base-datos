// El repositorio (memoria u Oracle) debe ofrecer:
//   buscar(nombre) -> { nombre, hash, bloqueado } | null
//   registrarFallo(nombre)     en Oracle: UPDATE + COMMIT; el trigger bloquea al 3.º
//   reiniciarIntentos(nombre)
import { verificar } from './password.js';

export async function iniciarSesion(repo, nombre, clave) {
  const usuario = await repo.buscar(nombre);
  if (!usuario) return { estado: 'invalido' };
  if (usuario.bloqueado) return { estado: 'bloqueado' };

  if (!(await verificar(clave, usuario.hash))) {
    await repo.registrarFallo(nombre);
    const actualizado = await repo.buscar(nombre);
    return { estado: actualizado.bloqueado ? 'bloqueado' : 'invalido' };
  }

  await repo.reiniciarIntentos(nombre);
  return { estado: 'ok', usuario: usuario.nombre };
}
