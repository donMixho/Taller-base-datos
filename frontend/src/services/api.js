async function pedir(ruta, { cuerpo, ...opciones } = {}) {
  let res;
  try {
    res = await fetch(`/api${ruta}`, {
      ...opciones,
      headers: cuerpo ? { 'Content-Type': 'application/json' } : undefined,
      body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    });
  } catch {
    throw new Error('No hay conexión con el servidor.');
  }
  if (res.status === 204) return null;
  const datos = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && ruta !== '/auth/login') window.dispatchEvent(new Event('sesion-expirada'));
    const error = new Error(datos.mensaje || 'No se pudo completar la solicitud. ¿Está encendido el backend?');
    error.errores = datos.errores;
    throw error;
  }
  return datos;
}

export const api = {
  sesion: () => pedir('/auth/sesion'),
  login: (usuario, clave) => pedir('/auth/login', { method: 'POST', cuerpo: { usuario, clave } }),
  logout: () => pedir('/auth/logout', { method: 'POST' }),
  recorridos: () => pedir('/recorridos'),
  opcionesSalida: () => pedir('/recorridos/opciones'),
  indicadores: () => pedir('/reportes/indicadores'),
  incidenciasAbiertas: () => pedir('/incidencias?estado=abierta'),
  registrarSalida: (salida) => pedir('/recorridos', { method: 'POST', cuerpo: salida }),
  incidencias: (estado) => pedir(`/incidencias${estado ? `?estado=${estado}` : ''}`),
  crearIncidencia: (datos) => pedir('/incidencias', { method: 'POST', cuerpo: datos }),
  actualizarIncidencia: (id, datos) => pedir(`/incidencias/${id}`, { method: 'PUT', cuerpo: datos }),
  eliminarIncidencia: (id) => pedir(`/incidencias/${id}`, { method: 'DELETE' }),
  agregarSeguimiento: (id, texto) => pedir(`/incidencias/${id}/seguimientos`, { method: 'POST', cuerpo: { texto } }),
  rutas: () => pedir('/rutas'),
  crearRuta: (datos) => pedir('/rutas', { method: 'POST', cuerpo: datos }),
  eliminarRuta: (id) => pedir(`/rutas/${id}`, { method: 'DELETE' }),
  conductores: () => pedir('/conductores'),
  crearConductor: (datos) => pedir('/conductores', { method: 'POST', cuerpo: datos }),
  frecuenciaConductores: () => pedir('/reportes/frecuencia-conductores'),
  mantencionesVencidas: () => pedir('/reportes/mantenciones-vencidas'),
};
