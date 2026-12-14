import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../services/api.js';
import { conFormato, formatoLugar } from '../services/formato.js';
import { enlaceMaps, mapaIncrustado } from '../services/maps.js';

const KEY = import.meta.env.VITE_GOOGLE_MAPS_KEY;
const MAX_PARADAS = 9;
const MAX_DESTINO = 21; // límite del nombre del recorrido en Oracle

export default function Rutas() {
  const [lista, setLista] = useState([]);
  const [elegida, setElegida] = useState(null);
  const [paradas, setParadas] = useState([]); // ids, para que cada campo conserve su texto
  const [aviso, setAviso] = useState('');
  const [porBorrar, setPorBorrar] = useState(null);
  const siguiente = useRef(0);
  const [exito, setExito] = useState('');

  const cargar = useCallback(
    () => api.rutas().then((r) => setLista(r.rutas), (e) => setAviso(e.message)),
    [],
  );
  useEffect(() => { cargar(); }, [cargar]);

  async function guardar(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    setAviso('');
    setExito('');
    try {
      const ruta = await api.crearRuta({ origen: f.get('origen'), destino: f.get('destino'), paradas: f.getAll('parada') });
      form.reset();
      setParadas([]);
      setElegida(ruta);
      setExito(`Ruta guardada. «${ruta.destino}» ya aparece como destino al registrar una salida.`);
      await cargar();
    } catch (err) {
      setAviso(Object.values(err.errores ?? {})[0] ?? err.message);
    }
  }

  async function eliminar(id) {
    try {
      await api.eliminarRuta(id);
      if (elegida?._id === id) setElegida(null);
      await cargar();
    } catch (err) {
      setAviso(err.message);
    }
  }

  return (
    <>
      <header className="cabecera">
        <div>
          <h1>Rutas</h1>
          <p>Cada ruta nueva crea su destino en Oracle para poder asignarle salidas</p>
        </div>
      </header>

      <div className="dos-columnas">
        <section>
          {exito && <p className="aviso exito" role="status">{exito}</p>}
          {elegida && (
            <div className="mapa">
              <h2>{elegida.origen} a {elegida.destino}</h2>
              {KEY ? (
                <iframe title="Mapa de la ruta" src={mapaIncrustado(elegida, KEY)} loading="lazy" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
              ) : (
                <p className="ayuda">El mapa dentro de la app aún no está activado.</p>
              )}
              <a href={enlaceMaps(elegida)} target="_blank" rel="noreferrer">Abrir en Google Maps</a>
            </div>
          )}

          {lista.length === 0 ? (
            <p className="vacio">No hay rutas guardadas.</p>
          ) : (
            <ul className="lista">
              {lista.map((r) => (
                <li className="ficha" key={r._id}>
                  <h3>{r.origen} a {r.destino}</h3>
                  <ol className="trazado" aria-label="Recorrido">
                    {[r.origen, ...r.paradas, r.destino].map((lugar, i) => <li key={i}>{lugar}</li>)}
                  </ol>
                  <div className="acciones">
                    <button type="button" className="boton-texto" onClick={() => setElegida(r)}>Ver ruta</button>
                    {porBorrar === r._id ? (
                      <>
                        <button type="button" className="boton-texto peligro" onClick={() => eliminar(r._id)}>Confirmar eliminación</button>
                        <button type="button" className="boton-texto" onClick={() => setPorBorrar(null)}>Cancelar</button>
                      </>
                    ) : (
                      <button type="button" className="boton-texto peligro" onClick={() => setPorBorrar(r._id)}>Eliminar</button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <form className="panel" onSubmit={guardar}>
          <h2>Nueva ruta</h2>
          <label>Origen<input name="origen" defaultValue="Puerto Montt" maxLength={120} required {...conFormato(formatoLugar)} /></label>
          {paradas.map((id, i) => (
            <div className="parada" key={id}>
              <label>Parada {i + 1}<input name="parada" maxLength={120} required {...conFormato(formatoLugar)} /></label>
              <button type="button" className="boton-texto peligro" onClick={() => setParadas(paradas.filter((p) => p !== id))}>Quitar</button>
            </div>
          ))}
          {paradas.length < MAX_PARADAS && (
            <button type="button" className="boton-texto" onClick={() => setParadas([...paradas, siguiente.current++])}>Agregar parada</button>
          )}
          <label>Destino<input name="destino" maxLength={MAX_DESTINO} placeholder="Localidad, por ejemplo Osorno" required {...conFormato(formatoLugar)} /></label>
          {aviso && <p className="aviso error" role="alert">{aviso}</p>}
          <button className="boton">Guardar ruta</button>
        </form>
      </div>
    </>
  );
}
