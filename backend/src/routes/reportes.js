import { Router } from 'express';
import { consultar } from '../db/oracle.js';

const router = Router();

const VENCIDAS = `
  SELECT b.patente AS "patente",
         TO_CHAR(f.fecha_revision, 'YYYY-MM-DD') AS "ultimaMantencion",
         TRUNC(SYSDATE) - TRUNC(f.fecha_vencimiento) AS "diasVencida"
    FROM bus b
    JOIN ficha_mantenimiento f ON f.id = b.ficha_mantenimiento_id
   WHERE f.fecha_vencimiento < TRUNC(SYSDATE)
   ORDER BY f.fecha_vencimiento`;

// Pendiente: sp_reporte_mantenciones_vencidas debe devolver un SYS_REFCURSOR.
router.get('/mantenciones-vencidas', async (req, res) => res.json({ buses: await consultar(VENCIDAS) }));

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

// Pendiente: cursores explícitos, RECORD y VARRAY.
router.get('/frecuencia-conductores', (req, res) => {
  res.status(501).json({ mensaje: 'Reporte pendiente.' });
});

export default router;
