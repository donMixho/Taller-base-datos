import { Router } from 'express';
import { consultar, consultarCursor } from '../db/oracle.js';

const router = Router();

router.get('/mantenciones-vencidas', async (req, res) =>
  res.json({ buses: await consultarCursor('BEGIN pkg_reportes.sp_mantenciones_vencidas(:datos); END;') }));

router.get('/frecuencia-conductores', async (req, res) =>
  res.json({ conductores: await consultarCursor('BEGIN pkg_reportes.sp_frecuencia_conductores(:datos); END;') }));

// Cifras del inicio. "Por vencer" = dentro de los próximos 60 días, para alcanzar a programar.
const POR_VENCER = 'BETWEEN TRUNC(SYSDATE) AND TRUNC(SYSDATE) + 60';
const BUSES = 'FROM bus b JOIN ficha_mantenimiento f ON f.id = b.ficha_mantenimiento_id';
const CONDUCTORES = 'FROM datos_conductor c JOIN licencias_conductor l ON l.id = c.licencias_conductor_id';
const INDICADORES = `
  SELECT (SELECT COUNT(*) FROM bus) AS "flota",
         (SELECT COUNT(*) ${BUSES} WHERE f.fecha_vencimiento < TRUNC(SYSDATE)) AS "mantencionVencida",
         (SELECT COUNT(*) ${BUSES} WHERE f.fecha_vencimiento ${POR_VENCER}) AS "mantencionPorVencer",
         (SELECT COUNT(*) ${CONDUCTORES}
           WHERE l.estaactiva = 0 OR l.fecha_vencimiento < TRUNC(SYSDATE)) AS "licenciaVencida",
         (SELECT COUNT(*) ${CONDUCTORES}
           WHERE l.estaactiva = 1 AND l.fecha_vencimiento ${POR_VENCER}) AS "licenciaPorVencer"
    FROM dual`;

router.get('/indicadores', async (req, res) => res.json((await consultar(INDICADORES))[0]));

export default router;
