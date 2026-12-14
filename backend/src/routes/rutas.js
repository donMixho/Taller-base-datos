import { Router } from 'express';
import * as repo from '../mongo/rutas.repo.js';
import { validarRuta } from '../services/validaciones.js';

const router = Router();

router.get('/', async (req, res) => res.json({ rutas: await repo.listar() }));

router.post('/', async (req, res) => res.status(201).json(await repo.crear(validarRuta(req.body))));

router.delete('/:id', async (req, res) => {
  if (!/^[a-f0-9]{24}$/i.test(req.params.id) || !(await repo.eliminar(req.params.id))) {
    return res.status(404).json({ mensaje: 'La ruta no existe.' });
  }
  res.status(204).end();
});

export default router;
