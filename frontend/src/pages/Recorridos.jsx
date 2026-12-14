import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import Estado from '../components/Estado.jsx';
import Filtros from '../components/Filtros.jsx';
import { api } from '../services/api.js';
import { filtrar, SIN_FILTROS } from '../services/filtros.js';
import { useDatos } from '../services/useDatos.js';

const LISTAS = [
  ['patente', 'Bus', 'buses'],
  ['rutConductor', 'Conductor', 'conductores'],
  ['idRecorrido', 'Destino', 'destinos'],
  ['andenEntrada', 'Andén de entrada', 'andenes'],
  ['andenSalida', 'Andén de salida', 'andenes'],
];
const fechaCorta = (iso) => iso.split('-').reverse().join('-');

const reportar = (r) =>
  `/incidencias?${new URLSearchParams({
    patente: r.patente,
    descripcion: `Recorrido a ${r.destino} del ${fechaCorta(r.fecha)}, ${r.entrada} a ${r.salida}, conductor ${r.conductor}. `,
  })}`;

function FormularioSalida({ alGuardar }) {
  const opciones = useDatos(api.opcionesSalida);
  const [aviso, setAviso] = useState(null);
  const [errores, setErrores] = useState({});
  const [enviando, setEnviando] = useState(false);

  async function registrar(e) {
    e.preventDefault();
    const form = e.currentTarget;
    setAviso(null);
    setErrores({});
    setEnviando(true);
    try {
      await api.registrarSalida(Object.fromEntries(new FormData(form)));
      setAviso({ tipo: 'exito', texto: 'Salida registrada.' });
      form.reset();
      alGuardar();
    } catch (err) {
      setErrores(err.errores ?? {});
      setAviso({ tipo: 'error', texto: err.message });
    }
    setEnviando(false);
  }

  const error = (nombre) => errores[nombre] && <span className="error-campo">{errores[nombre]}</span>;

  return (
    <form className="panel" onSubmit={registrar}>
      <h2>Registrar salida</h2>
      <Estado {...opciones}>
        {() => (
          <>
            {LISTAS.map(([nombre, etiqueta, lista]) => (
              <label key={nombre}>
                {etiqueta}
                <select name={nombre} required defaultValue="">
                  <option value="" disabled>Elegir…</option>
                  {opciones.datos[lista].map((o) => <option key={o.valor} value={o.valor} disabled={o.bloqueado === 1}>{o.nombre}</option>)}
                </select>
                {error(nombre)}
              </label>
            ))}
            <label>
              Fecha
              <input name="fecha" type="date" required defaultValue={new Date().toLocaleDateString('en-CA')} />
              {error('fecha')}
            </label>
            <label>
              Hora de entrada
              <input name="horaEntrada" type="time" step="300" required />
              {error('horaEntrada')}
            </label>
            <label>
              Hora de salida
              <input name="horaSalida" type="time" step="300" required />
              {error('horaSalida')}
            </label>
            {aviso && <p className={`aviso ${aviso.tipo}`} role="status">{aviso.texto}</p>}
            <button className="boton" disabled={enviando}>Registrar salida</button>
          </>
        )}
      </Estado>
    </form>
  );
}

export default function Recorridos() {
  const [version, setVersion] = useState(0); // cambia para volver a pedir la lista
  const pedir = useCallback(() => api.recorridos(), [version]);
  const lista = useDatos(pedir);
  const [filtros, setFiltros] = useState(SIN_FILTROS);

  return (
    <>
      <header className="cabecera">
        <div>
          <h1>Recorridos</h1>
          <p>Salidas registradas</p>
        </div>
      </header>

      <div className="dos-columnas">
        <section>
          <Filtros valores={filtros} alCambiar={setFiltros} />
          <Estado {...lista}>
            {() => {
              const filas = filtrar(lista.datos.recorridos, filtros);
              if (!filas.length) return <p className="vacio">Ningún recorrido coincide con la búsqueda.</p>;
              return (
                <>
                  <p className="ayuda">{filas.length} recorridos</p>
                  <div className="tabla">
                    <table>
                      <thead>
                        <tr><th>Fecha</th><th>Patente</th><th>Conductor</th><th>Destino</th><th>Entrada</th><th>Salida</th><th>Incidente</th></tr>
                      </thead>
                      <tbody>
                        {filas.map((r) => (
                          <tr key={r.id}>
                            <td data-titulo="Fecha">{fechaCorta(r.fecha)}</td>
                            <td data-titulo="Patente">{r.patente}</td>
                            <td data-titulo="Conductor">{r.conductor}</td>
                            <td data-titulo="Destino">{r.destino}</td>
                            <td data-titulo="Entrada">{r.entrada}</td>
                            <td data-titulo="Salida">{r.salida}</td>
                            <td data-titulo="Incidente"><Link className="boton-texto" to={reportar(r)}>Reportar</Link></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              );
            }}
          </Estado>
        </section>

        <FormularioSalida alGuardar={() => setVersion((v) => v + 1)} />
      </div>
    </>
  );
}
