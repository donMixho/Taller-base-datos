import { Router } from 'express';
import { validarConductor } from '../services/validaciones.js';

const router = Router();

// TEMPORAL: en memoria hasta conectar la tabla de conductores de Oracle.
const conductores = [];

router.get('/', (req, res) => res.json({ conductores }));

router.post('/', (req, res) => {
  const conductor = validarConductor(req.body);
  if (conductores.some((c) => c.rut === conductor.rut)) {
    return res.status(409).json({ mensaje: 'Ya existe un conductor con ese RUT.' });
  }
  conductores.push(conductor);
  res.status(201).json(conductor);
});

export default router;
