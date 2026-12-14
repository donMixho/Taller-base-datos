import { Router } from 'express';
import { consultar, obtenerConexion } from '../db/oracle.js';
import { validarConductor } from '../services/validaciones.js';

const router = Router();

// Estado de la licencia calculado en Oracle, para ver de un vistazo a quién se le puede asignar una salida.
const LISTAR = `
  SELECT c.rut AS "rut",
         c.nombres || ' ' || c.apellido_paterno AS "nombre",
         TO_CHAR(l.fecha_vencimiento, 'YYYY-MM-DD') AS "venceLicencia",
         CASE WHEN l.estaactiva = 0 THEN 'inhabilitada'
              WHEN l.fecha_vencimiento < TRUNC(SYSDATE) THEN 'vencida'
              WHEN l.fecha_vencimiento <= TRUNC(SYSDATE) + 60 THEN 'por vencer'
              ELSE 'vigente' END AS "estado"
    FROM datos_conductor c
    JOIN licencias_conductor l ON l.id = c.licencias_conductor_id
   ORDER BY c.nombres, c.apellido_paterno`;

router.get('/', async (req, res) => res.json({ conductores: await consultar(LISTAR) }));

router.post('/', async (req, res) => {
  const d = validarConductor(req.body); // lanza DatosInvalidos
  const conexion = await obtenerConexion();
  try {
    // pkg_mantenedores valida RUT repetido (-20008) y licencia vencida (-20007).
    await conexion.execute(
      `BEGIN pkg_mantenedores.sp_registrar_conductor(
         :rut, :nombres, :apellido, :apellidoMaterno, :telefono, :tipoLicencia,
         TO_DATE(:venceLicencia, 'YYYY-MM-DD')); END;`,
      d,
    );
    await conexion.commit();
  } finally {
    await conexion.close(); // sin commit, close() deshace lo pendiente
  }
  res.status(201).json({ rut: d.rut, nombre: `${d.nombres} ${d.apellido}`, venceLicencia: d.venceLicencia, estado: 'vigente' });
});

export default router;
