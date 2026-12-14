// Usuarios en Oracle (tabla USUARIO_SISTEMA). Script: database/oracle/05_login_conductores_rutas.sql
// La app solo suma intentos o marca el acceso; el trigger TRG_BLOQUEO_LOGIN decide el bloqueo
// y deja la bitácora (FALLO, BLOQUEO, INGRESO, DESBLOQUEO) en BITACORA_LOGIN.
import { obtenerConexion } from '../db/oracle.js';

async function ejecutar(sql, binds) {
  const conexion = await obtenerConexion();
  try {
    const r = await conexion.execute(sql, binds, { autoCommit: true });
    return r.rows;
  } finally {
    await conexion.close();
  }
}

export function crearRepoOracle() {
  return {
    async buscar(nombre) {
      const filas = await ejecutar(
        'SELECT nombre, clave_hash, bloqueado FROM usuario_sistema WHERE nombre = :nombre',
        { nombre },
      );
      const [fila] = filas ?? [];
      return fila ? { nombre: fila[0], hash: fila[1], bloqueado: fila[2] === 1 } : null;
    },
    async registrarFallo(nombre) {
      await ejecutar(
        'UPDATE usuario_sistema SET intentos_fallidos = intentos_fallidos + 1 WHERE nombre = :nombre',
        { nombre },
      );
    },
    async reiniciarIntentos(nombre) {
      await ejecutar(
        'UPDATE usuario_sistema SET intentos_fallidos = 0, ultimo_acceso = SYSTIMESTAMP WHERE nombre = :nombre',
        { nombre },
      );
    },
  };
}
