// Crea un usuario de la app en Oracle o lo desbloquea. La clave se pide por teclado
// y solo se guarda su hash (nunca queda en archivos).
//   npm run usuario -- crear NOMBRE
//   npm run usuario -- desbloquear NOMBRE
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import { obtenerConexion } from '../src/db/oracle.js';
import { hashear } from '../src/services/password.js';

const [accion, nombre] = process.argv.slice(2);
if (!['crear', 'desbloquear'].includes(accion) || !/^[a-z0-9._-]{3,50}$/i.test(nombre ?? '')) {
  console.log('Uso: npm run usuario -- crear NOMBRE   |   npm run usuario -- desbloquear NOMBRE');
  process.exit(1);
}

async function pedirClave(pregunta) {
  process.stdout.write(pregunta);
  const silencio = new Writable({ write: (trozo, codificacion, listo) => listo() }); // oculta lo escrito
  const rl = createInterface({ input: process.stdin, output: silencio, terminal: true });
  const clave = await rl.question('');
  rl.close();
  process.stdout.write('\n');
  return clave;
}

const conexion = await obtenerConexion();
try {
  if (accion === 'crear') {
    const clave = await pedirClave('Clave (mín. 10 caracteres): ');
    if (clave.length < 10) throw new Error('La clave debe tener al menos 10 caracteres.');
    if (clave !== (await pedirClave('Repite la clave: '))) throw new Error('Las claves no coinciden.');
    await conexion.execute(
      `MERGE INTO usuario_sistema u USING (SELECT :nombre nombre, :hash hash FROM dual) n
         ON (u.nombre = n.nombre)
       WHEN MATCHED THEN UPDATE SET u.clave_hash = n.hash
       WHEN NOT MATCHED THEN INSERT (nombre, clave_hash) VALUES (n.nombre, n.hash)`,
      { nombre, hash: await hashear(clave) },
      { autoCommit: true },
    );
    console.log(`Usuario ${nombre} listo.`);
  } else {
    // El trigger quita el bloqueo y lo anota en BITACORA_LOGIN.
    const r = await conexion.execute(
      'UPDATE usuario_sistema SET intentos_fallidos = 0 WHERE nombre = :nombre',
      { nombre },
      { autoCommit: true },
    );
    console.log(r.rowsAffected ? `Usuario ${nombre} desbloqueado.` : 'Ese usuario no existe.');
  }
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally {
  await conexion.close();
  process.exit();
}
