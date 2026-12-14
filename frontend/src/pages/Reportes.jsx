import Estado from '../components/Estado.jsx';
import TablaMantenciones from '../components/TablaMantenciones.jsx';
import { api } from '../services/api.js';
import { useDatos } from '../services/useDatos.js';

export default function Reportes() {
  const mantenciones = useDatos(api.mantencionesVencidas);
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
        <p className="vacio">Aún no está disponible. Se activará cuando el reporte exista en Oracle.</p>
      </section>
    </>
  );
}
