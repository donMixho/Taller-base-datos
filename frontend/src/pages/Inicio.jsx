import { useState } from 'react';
import { Link } from 'react-router-dom';
import Estado from '../components/Estado.jsx';
import Filtros from '../components/Filtros.jsx';
import Indicadores from '../components/Indicadores.jsx';
import LineaJornada from '../components/LineaJornada.jsx';
import TablaMantenciones from '../components/TablaMantenciones.jsx';
import { api } from '../services/api.js';
import { filtrar, SIN_FILTROS } from '../services/filtros.js';
import { useDatos } from '../services/useDatos.js';

export default function Inicio() {
  const recorridos = useDatos(api.recorridos);
  const mantenciones = useDatos(api.mantencionesVencidas);
  const [filtros, setFiltros] = useState(SIN_FILTROS);
  const hoy = new Date().toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long' });
  const hoyIso = new Date().toLocaleDateString('en-CA'); // AAAA-MM-DD en hora local
  const todos = recorridos.datos?.recorridos ?? [];
  // La lista viene de la fecha más nueva a la más antigua. Si hoy no hay registros, se muestra el último día.
  const ultimo = todos.find((r) => r.fecha <= hoyIso)?.fecha;
  const delUltimo = todos.filter((r) => r.fecha === ultimo);
  const dia = filtros.fecha || ultimo;
  const visibles = filtrar(todos, { ...filtros, fecha: dia });

  return (
    <>
      <header className="cabecera">
        <div>
          <h1>Jornada de hoy</h1>
          <p>{hoy.charAt(0).toUpperCase() + hoy.slice(1)}</p>
        </div>
        <Link className="boton" to="/recorridos">Registrar salida</Link>
      </header>

      <Indicadores recorridos={recorridos} delDia={delUltimo} />

      <section>
        <h2>Recorridos por bus</h2>
        <Filtros valores={{ ...filtros, fecha: dia ?? '' }} alCambiar={setFiltros} />
        {dia && dia !== hoyIso && <p className="ayuda">Mostrando el día {dia.split('-').reverse().join('-')}.</p>}
        <Estado {...recorridos}>
          {() =>
            visibles.length ? (
              <LineaJornada recorridos={visibles} esHoy={dia === hoyIso} />
            ) : (
              <p className="vacio">Ningún recorrido coincide con la búsqueda.</p>
            )
          }
        </Estado>
      </section>

      <section>
        <h2>Mantenciones vencidas</h2>
        <Estado {...mantenciones}>{() => <TablaMantenciones buses={mantenciones.datos.buses} />}</Estado>
      </section>
    </>
  );
}
