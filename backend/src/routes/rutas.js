import { Router } from 'express';
import { obtenerConexion } from '../db/oracle.js';
import * as repo from '../mongo/rutas.repo.js';
import { validarRuta } from '../services/validaciones.js';

const router = Router();

router.get('/', async (req, res) => res.json({ rutas: await repo.listar() }));

// Una ruta nueva crea su recorrido en Oracle (para que aparezca como destino al registrar salidas)
// y guarda las paradas en MongoDB con el id de ese recorrido. Si MongoDB falla, Oracle hace ROLLBACK.
router.post('/', async (req, res) => {
  const datos = validarRuta(req.body);
  const conexion = await obtenerConexion();
  try {
    const { default: oracledb } = await import('oracledb');
    const { outBinds } = await conexion.execute(
      'BEGIN pkg_mantenedores.sp_crear_recorrido(:destino, :id); END;',
      { destino: datos.destino, id: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER } },
    );
    const ruta = await repo.crear({ ...datos, recorridoId: outBinds.id });
    await conexion.commit();
    res.status(201).json(ruta);
  } finally {
    await conexion.close();
  }
});

// Borra el recorrido de Oracle y la ruta de MongoDB como una sola operación.
// Si Oracle rechaza el borrado (ORA-02292: el destino tiene salidas), no se borra nada.
router.delete('/:id', async (req, res) => {
  const ruta = /^[a-f0-9]{24}$/i.test(req.params.id) && (await repo.buscar(req.params.id));
  if (!ruta) return res.status(404).json({ mensaje: 'La ruta no existe.' });

  const conexion = await obtenerConexion();
  try {
    if (ruta.recorridoId != null) {
      await conexion.execute('DELETE FROM recorridos WHERE id = :id', { id: ruta.recorridoId });
    }
    await repo.eliminar(req.params.id);
    await conexion.commit();
  } catch (err) {
    await conexion.rollback();
    throw err;
  } finally {
    await conexion.close();
  }
  res.status(204).end();
});

export default router;
