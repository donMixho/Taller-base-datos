import { Link } from 'react-router-dom';
import { api } from '../services/api.js';
import { useDatos } from '../services/useDatos.js';

function Indicador({ a, titulo, valor, detalle, alerta }) {
  return (
    <Link className={`indicador${alerta ? ' alerta' : ''}`} to={a}>
      <span>{titulo}</span>
      <strong>{valor ?? '—'}</strong>
      <small>{detalle}</small>
    </Link>
  );
}

const detalleDe = ({ cargando, error }, texto) => (cargando ? 'Cargando…' : error ? 'No se pudo cargar' : texto());

export default function Indicadores({ recorridos, delDia }) {
  const cifras = useDatos(api.indicadores);
  const abiertas = useDatos(api.incidenciasAbiertas);
  const c = cifras.datos;
  const pendientes = abiertas.datos?.incidencias.length;
  const buses = new Set(delDia.map((r) => r.patente)).size;

  return (
    <div className="indicadores">
      <Indicador
        a="/recorridos"
        titulo="Salidas del día"
        valor={recorridos.datos && delDia.length}
        detalle={detalleDe(recorridos, () => `${buses} de ${c?.flota ?? '—'} buses en operación`)}
      />
      <Indicador
        a="/incidencias"
        titulo="Incidencias abiertas"
        valor={pendientes}
        alerta={pendientes > 0}
        detalle={detalleDe(abiertas, () => (pendientes ? 'Requieren seguimiento' : 'Sin pendientes'))}
      />
      <Indicador
        a="/reportes"
        titulo="Buses: mantención"
        valor={c && c.mantencionVencida + c.mantencionPorVencer}
        alerta={c?.mantencionVencida > 0}
        detalle={detalleDe(cifras, () => `${c.mantencionVencida} vencidas · ${c.mantencionPorVencer} vencen en 60 días`)}
      />
      <Indicador
        a="/conductores"
        titulo="Conductores: licencia"
        valor={c && c.licenciaVencida + c.licenciaPorVencer}
        alerta={c?.licenciaVencida > 0}
        detalle={detalleDe(cifras, () => `${c.licenciaVencida} vencidas · ${c.licenciaPorVencer} vencen en 60 días`)}
      />
    </div>
  );
}
