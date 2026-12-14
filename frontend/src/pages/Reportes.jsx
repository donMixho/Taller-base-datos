import Estado from '../components/Estado.jsx';
import TablaMantenciones from '../components/TablaMantenciones.jsx';
import { api } from '../services/api.js';
import { useDatos } from '../services/useDatos.js';

const fechaCorta = (iso) => (iso ? iso.split('-').reverse().join('-') : 'Sin viajes');

function TablaFrecuencia({ conductores }) {
  if (!conductores.length) return <p className="vacio">No hay conductores registrados.</p>;
  return (
    <div className="tabla">
      <table>
        <thead>
          <tr><th>Conductor</th><th>Último viaje</th><th className="num">Viajes</th></tr>
        </thead>
        <tbody>
          {conductores.map((c) => (
            <tr key={c.rut}>
              <td data-titulo="Conductor">{c.nombre}</td>
              <td data-titulo="Último viaje">{fechaCorta(c.ultimoViaje)}</td>
              <td className="num" data-titulo="Viajes">{c.viajes}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Reportes() {
  const mantenciones = useDatos(api.mantencionesVencidas);
  const frecuencia = useDatos(api.frecuenciaConductores);
  return (
    <>
      <header className="cabecera">
        <div>
          <h1>Reportes</h1>
          <p>Información del terminal</p>
        </div>
      </header>

      <section>
        <h2>Buses con mantención vencida</h2>
        <Estado {...mantenciones}>{() => <TablaMantenciones buses={mantenciones.datos.buses} />}</Estado>
      </section>

      <section>
        <h2>Frecuencia de viajes por conductor</h2>
        <Estado {...frecuencia}>{() => <TablaFrecuencia conductores={frecuencia.datos.conductores} />}</Estado>
      </section>
    </>
  );
}
