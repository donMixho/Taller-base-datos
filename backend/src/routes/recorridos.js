import { Router } from 'express';
import { consultar, obtenerConexion } from '../db/oracle.js';
import { validarSalida } from '../services/validaciones.js';

const router = Router();

const LISTAR = `
  SELECT r.id AS "id",
         r.bus_patente AS "patente",
         c.nombres || ' ' || c.apellido_paterno AS "conductor",
         REGEXP_REPLACE(rc.nombre_recorrido, '^Terminal-', '') AS "destino",
         TO_CHAR(r.fecha_recorrido, 'YYYY-MM-DD') AS "fecha",
         he.hora_slot AS "entrada",
         hs.hora_slot AS "salida"
    FROM registro_recorrido_bus r
    JOIN datos_conductor c ON c.rut = r.datos_conductor_rut
    JOIN recorridos rc ON rc.id = r.recorridos_id
    JOIN horarios he ON he.id = r.horario_entrada_id
    JOIN horarios hs ON hs.id = r.horario_salida_id
   ORDER BY r.fecha_recorrido DESC, hs.hora_slot`;

// Listas para elegir en el formulario, así nadie escribe IDs internos.
const OPCIONES = {
  buses: `SELECT patente AS "valor", patente AS "nombre" FROM bus ORDER BY patente`,
  // Los conductores con licencia vencida o inhabilitada se muestran, pero no se pueden elegir.
  conductores: `SELECT c.rut AS "valor",
                       c.nombres || ' ' || c.apellido_paterno ||
                       CASE WHEN l.estaactiva = 0 OR l.fecha_vencimiento < TRUNC(SYSDATE)
                            THEN ' (licencia no vigente)' END AS "nombre",
                       CASE WHEN l.estaactiva = 0 OR l.fecha_vencimiento < TRUNC(SYSDATE)
                            THEN 1 ELSE 0 END AS "bloqueado"
                  FROM datos_conductor c
                  JOIN licencias_conductor l ON l.id = c.licencias_conductor_id
                 ORDER BY c.nombres`,
  destinos: `SELECT id AS "valor", REGEXP_REPLACE(nombre_recorrido, '^Terminal-', '') AS "nombre"
               FROM recorridos ORDER BY 2`,
  andenes: `SELECT id AS "valor", identificado_carril AS "nombre" FROM carril_terminal ORDER BY id`,
};

router.get('/', async (req, res) => res.json({ recorridos: await consultar(LISTAR) }));

router.get('/opciones', async (req, res) => {
  const entradas = await Promise.all(
    Object.entries(OPCIONES).map(async ([nombre, sql]) => [nombre, await consultar(sql)]),
  );
  res.json(Object.fromEntries(entradas));
});

router.post('/', async (req, res) => {
  const d = validarSalida(req.body); // lanza DatosInvalidos
  const conexion = await obtenerConexion();
  try {
    const horario = async (hora) =>
      (await conexion.execute('SELECT id FROM horarios WHERE hora_slot = :hora', { hora })).rows[0]?.[0];
    const [horarioEntrada, horarioSalida] = [await horario(d.horaEntrada), await horario(d.horaSalida)];
    if (!horarioEntrada || !horarioSalida) return res.status(422).json({ mensaje: 'El horario indicado no existe.' });

    // Secuencia de Oracle (script 06): dos salidas a la vez nunca reciben el mismo ID.
    const id = (await conexion.execute('SELECT seq_registro_recorrido_bus.NEXTVAL FROM dual')).rows[0][0];
    const datos = {
      id, fecha: d.fecha, rut: d.rutConductor, patente: d.patente, recorrido: d.idRecorrido,
      andenEntrada: d.andenEntrada, andenSalida: d.andenSalida, horarioEntrada, horarioSalida,
    };
    // El procedimiento valida licencia y mantención. La app confirma: sin commit, close() deshace.
    await conexion.execute(
      `BEGIN pkg_gestion_terminales.sp_registrar_salida_bus(
         :id, TO_DATE(:fecha, 'YYYY-MM-DD'), :rut, :patente, :recorrido,
         :andenEntrada, :andenSalida, :horarioEntrada, :horarioSalida); END;`,
      datos,
    );
    await conexion.commit();
    res.status(201).json({ id });
  } finally {
    await conexion.close();
  }
});

export default router;
