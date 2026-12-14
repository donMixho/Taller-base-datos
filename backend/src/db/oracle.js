// Conexión a Oracle.
let pool;

export async function obtenerConexion() {
  if (!pool) {
    const { default: oracledb } = await import('oracledb');
    pool = oracledb.createPool({
      user: process.env.ORACLE_USER,
      password: process.env.ORACLE_PASSWORD,
      connectString: process.env.ORACLE_CONNECT_STRING,
    });
    // Si falla, se reintenta en la próxima llamada.
    pool.catch(() => (pool = undefined));
  }
  return (await pool).getConnection(); // devolver con connection.close()
}

// Ejecuta un SELECT y devuelve las filas como objetos (columnas en MAYÚSCULAS).
export async function consultar(sql) {
  const conexion = await obtenerConexion();
  try {
    const { default: oracledb } = await import('oracledb');
    const { rows } = await conexion.execute(sql, [], { outFormat: oracledb.OUT_FORMAT_OBJECT });
    return rows;
  } finally {
    await conexion.close();
  }
}

// Ejecuta un procedimiento que devuelve un SYS_REFCURSOR en :datos.
export async function consultarCursor(plsql) {
  const conexion = await obtenerConexion();
  try {
    const { default: oracledb } = await import('oracledb');
    const { outBinds } = await conexion.execute(
      plsql,
      { datos: { dir: oracledb.BIND_OUT, type: oracledb.CURSOR } },
      { outFormat: oracledb.OUT_FORMAT_OBJECT },
    );
    try {
      return await outBinds.datos.getRows();
    } finally {
      await outBinds.datos.close();
    }
  } finally {
    await conexion.close();
  }
}
