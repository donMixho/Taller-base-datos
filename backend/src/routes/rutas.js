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

router.delete('/:id', async (req, res) => {
  if (!/^[a-f0-9]{24}$/i.test(req.params.id) || !(await repo.eliminar(req.params.id))) {
    return res.status(404).json({ mensaje: 'La ruta no existe.' });
  }
  res.status(204).end();
});

export default router;
