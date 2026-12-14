import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../services/api.js';
import { conFormato, formatoFrase, formatoPatente, soloDigitos } from '../services/formato.js';

// Debe coincidir con TIPOS en backend/src/services/incidencias.js
const TIPOS = {
  falla_mecanica: { nombre: 'Falla mecánica', campos: { componente: 'Componente' } },
  atraso: { nombre: 'Atraso', campos: { minutos: 'Minutos de atraso' } },
  accidente: { nombre: 'Accidente', campos: { lugar: 'Lugar', lesionados: 'Lesionados' } },
  otro: { nombre: 'Otro', campos: {} },
};
const NUMERICOS = ['minutos', 'lesionados'];
const fechaHora = (iso) => new Date(iso).toLocaleString('es-CL', { dateStyle: 'short', timeStyle: 'short' });

function Formulario({ inicial, sugerido, alGuardar, alCancelar }) {
  const [tipo, setTipo] = useState(inicial?.tipo ?? 'falla_mecanica');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function enviar(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const detalle = Object.fromEntries(Object.keys(TIPOS[tipo].campos).map((c) => [c, f.get(c)]));
    setEnviando(true);
    setError('');
    try {
      await alGuardar({
        tipo,
        detalle,
        patente: f.get('patente'),
        descripcion: f.get('descripcion'),
        estado: f.get('estado') ?? 'abierta',
      });
      if (!inicial) form.reset();
    } catch (err) {
      setError(err.message);
    }
    setEnviando(false);
  }

  return (
    <form className="panel" onSubmit={enviar}>
      <h2>{inicial ? 'Editar incidencia' : 'Nueva incidencia'}</h2>
      <label>
        Tipo
        <select value={tipo} onChange={(e) => setTipo(e.target.value)} disabled={Boolean(inicial)}>
          {Object.entries(TIPOS).map(([valor, t]) => <option key={valor} value={valor}>{t.nombre}</option>)}
        </select>
      </label>
      <label>Patente<input name="patente" defaultValue={inicial?.patente ?? sugerido?.patente ?? ''} required {...conFormato(formatoPatente)} /></label>
      {Object.entries(TIPOS[tipo].campos).map(([campo, etiqueta]) => (
        <label key={campo}>
          {etiqueta}
          <input
            name={campo}
            type={NUMERICOS.includes(campo) ? 'number' : 'text'}
            min={0}
            defaultValue={inicial?.detalle[campo]}
            required
            {...conFormato(NUMERICOS.includes(campo) ? soloDigitos : formatoFrase)}
          />
        </label>
      ))}
      <label>Descripción<textarea name="descripcion" rows={3} maxLength={500} defaultValue={inicial?.descripcion ?? sugerido?.descripcion ?? ''} required {...conFormato(formatoFrase)} /></label>
      {inicial && (
        <label>
          Estado
          <select name="estado" defaultValue={inicial.estado}>
            <option value="abierta">Abierta</option>
            <option value="cerrada">Cerrada</option>
          </select>
        </label>
      )}
      {error && <p className="aviso error" role="alert">{error}</p>}
      <button className="boton" disabled={enviando}>{inicial ? 'Guardar cambios' : 'Crear incidencia'}</button>
      {inicial && <button type="button" className="boton-texto" onClick={alCancelar}>Cancelar edición</button>}
    </form>
  );
}

function Incidencia({ dato, alEditar, alCambiar }) {
  const [confirmando, setConfirmando] = useState(false);
  const [error, setError] = useState('');
  const t = TIPOS[dato.tipo];

  async function ejecutar(accion) {
    setError('');
    try {
      await accion();
      await alCambiar();
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    }
  }

  async function seguir(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const texto = new FormData(form).get('texto');
    if (await ejecutar(() => api.agregarSeguimiento(dato._id, texto))) form.reset();
  }

  return (
    <li className="ficha">
      <div className="ficha-titulo">
        <h3>{dato.patente} · {t.nombre}</h3>
        <span className={`estado ${dato.estado}`}>{dato.estado === 'abierta' ? 'Abierta' : 'Cerrada'}</span>
      </div>
      <p>{dato.descripcion}</p>
      <p className="ayuda">
        {Object.entries(t.campos).map(([c, etiqueta]) => `${etiqueta}: ${dato.detalle[c]} · `)}
        {fechaHora(dato.creadaEn)}
      </p>

      <details>
        <summary>Seguimiento ({dato.seguimientos.length})</summary>
        <ul>
          {dato.seguimientos.map((s, i) => (
            <li key={i}>{s.texto} <small>{s.autor}, {fechaHora(s.fecha)}</small></li>
          ))}
        </ul>
        <form onSubmit={seguir}>
          <input name="texto" aria-label="Nuevo seguimiento" placeholder="Escribe una actualización" maxLength={500} required {...conFormato(formatoFrase)} />
          <button className="boton-texto">Agregar</button>
        </form>
      </details>

      {error && <p className="aviso error" role="alert">{error}</p>}
      <div className="acciones">
        {confirmando ? (
          <>
            <span>¿Eliminar definitivamente?</span>
            <button type="button" className="boton-texto peligro" onClick={() => ejecutar(() => api.eliminarIncidencia(dato._id))}>Sí, eliminar</button>
            <button type="button" className="boton-texto" onClick={() => setConfirmando(false)}>No</button>
          </>
        ) : (
          <>
            <button type="button" className="boton-texto" onClick={alEditar}>Editar</button>
            <button type="button" className="boton-texto peligro" onClick={() => setConfirmando(true)}>Eliminar</button>
          </>
        )}
      </div>
    </li>
  );
}

export default function Incidencias() {
  const [estado, setEstado] = useState('');
  const [lista, setLista] = useState(null);
  const [error, setError] = useState('');
  const [editando, setEditando] = useState(null);
  const [exito, setExito] = useState('');
  // Desde "Reportar" en Recorridos llegan la patente y el detalle del viaje.
  const [params] = useSearchParams();
  const sugerido = { patente: params.get('patente'), descripcion: params.get('descripcion') };

  const cargar = useCallback(
    () =>
      api.incidencias(estado).then(
        (r) => { setLista(r.incidencias); setError(''); },
        (e) => { setLista([]); setError(e.message); },
      ),
    [estado],
  );
  useEffect(() => { cargar(); }, [cargar]);

  async function guardar(datos) {
    if (editando) await api.actualizarIncidencia(editando._id, datos);
    else await api.crearIncidencia(datos);
    setExito(editando ? 'Cambios guardados.' : 'Incidencia creada.');
    setEditando(null);
    await cargar();
  }

  return (
    <>
      <header className="cabecera">
        <div>
          <h1>Incidencias</h1>
          <p>Fallas, atrasos y accidentes por bus</p>
        </div>
        <label>
          Mostrar
          <select value={estado} onChange={(e) => setEstado(e.target.value)}>
            <option value="">Todas</option>
            <option value="abierta">Abiertas</option>
            <option value="cerrada">Cerradas</option>
          </select>
        </label>
      </header>

      <div className="dos-columnas">
        <section>
          {error && <p className="aviso error" role="alert">{error}</p>}
          {exito && <p className="aviso exito" role="status">{exito}</p>}
          {!lista && <div className="esqueleto" role="status" aria-label="Cargando" />}
          {lista && !lista.length && !error && <p className="vacio">No hay incidencias. Crea la primera con el formulario.</p>}
          <ul className="lista">
            {lista?.map((i) => (
              <Incidencia key={i._id} dato={i} alEditar={() => setEditando(i)} alCambiar={cargar} />
            ))}
          </ul>
        </section>
        <Formulario key={editando?._id ?? 'nueva'} inicial={editando} sugerido={sugerido} alGuardar={guardar} alCancelar={() => setEditando(null)} />
      </div>
    </>
  );
}
