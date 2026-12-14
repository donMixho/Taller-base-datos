import { Router } from 'express';
import * as repo from '../mongo/incidencias.repo.js';
import { ESTADOS, validarDatos, validarSeguimiento } from '../services/incidencias.js';

const router = Router();
const idValido = (id) => /^[a-f0-9]{24}$/i.test(id);
const noExiste = (res) => res.status(404).json({ mensaje: 'La incidencia no existe.' });

router.get('/', async (req, res) => {
  const { estado, patente } = req.query;
  const filtro = {};
  if (ESTADOS.includes(estado)) filtro.estado = estado;
  if (typeof patente === 'string' && patente) filtro.patente = patente.toUpperCase();
  res.json({ incidencias: await repo.listar(filtro) });
});

router.post('/', async (req, res) => {
  const tipo = req.body?.tipo;
  res.status(201).json(await repo.crear({ tipo, ...validarDatos(req.body, tipo) }));
});

router.put('/:id', async (req, res) => {
  const actual = idValido(req.params.id) && (await repo.buscar(req.params.id));
  if (!actual) return noExiste(res);
  const cambiada = await repo.actualizar(req.params.id, validarDatos(req.body, actual.tipo));
  return cambiada ? res.json(cambiada) : noExiste(res);
});

router.post('/:id/seguimientos', async (req, res) => {
  if (!idValido(req.params.id)) return noExiste(res);
  const seguimiento = { texto: validarSeguimiento(req.body), autor: req.usuario, fecha: new Date() };
  const cambiada = await repo.agregarSeguimiento(req.params.id, seguimiento);
  return cambiada ? res.status(201).json(cambiada) : noExiste(res);
});

router.delete('/:id', async (req, res) => {
  if (!idValido(req.params.id) || !(await repo.eliminar(req.params.id))) return noExiste(res);
  res.status(204).end();
});

export default router;
