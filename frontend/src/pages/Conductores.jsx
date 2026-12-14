import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api.js';
import { conFormato, formatoNombre, formatoRut } from '../services/formato.js';

const hoy = () => new Date().toLocaleDateString('en-CA');
const CAMPOS = [
  ['rut', 'RUT', { placeholder: '12.345.678-5', ...conFormato(formatoRut) }],
  ['nombres', 'Nombres', { autoCapitalize: 'words', maxLength: 40, ...conFormato(formatoNombre) }],
  ['apellido', 'Apellido paterno', { autoCapitalize: 'words', maxLength: 40, ...conFormato(formatoNombre) }],
  ['apellidoMaterno', 'Apellido materno', { autoCapitalize: 'words', maxLength: 40, ...conFormato(formatoNombre) }],
  ['telefono', 'Celular', { type: 'tel', placeholder: '9 1234 5678', maxLength: 16 }],
  ['tipoLicencia', 'Tipo de licencia', { opciones: ['Clase A1', 'Clase A2', 'Clase A3'] }],
  ['venceLicencia', 'Vencimiento de la licencia', { type: 'date', min: hoy() }],
];
const fechaCorta = (iso) => iso.split('-').reverse().join('-');

export default function Conductores() {
  const [lista, setLista] = useState([]);
  const [aviso, setAviso] = useState('');
  const [errores, setErrores] = useState({});
  const [exito, setExito] = useState('');

  const cargar = useCallback(
    () => api.conductores().then((r) => setLista(r.conductores), (e) => setAviso(e.message)),
    [],
  );
  useEffect(() => { cargar(); }, [cargar]);

  async function registrar(e) {
    e.preventDefault();
    const form = e.currentTarget;
    setAviso('');
    setErrores({});
    setExito('');
    try {
      await api.crearConductor(Object.fromEntries(new FormData(form)));
      form.reset();
      setExito('Conductor registrado. Ya aparece al registrar una salida.');
      await cargar();
    } catch (err) {
      setErrores(err.errores ?? {});
      setAviso(err.message);
    }
  }

  return (
    <>
      <header className="cabecera">
        <div>
          <h1>Conductores</h1>
          <p>Registrados en Oracle. Solo los que tienen licencia vigente pueden salir en un recorrido</p>
        </div>
      </header>

      <div className="dos-columnas">
        <section>
          {exito && <p className="aviso exito" role="status">{exito}</p>}
          {lista.length === 0 ? (
            <p className="vacio">No hay conductores registrados.</p>
          ) : (
            <div className="tabla">
              <table>
                <thead><tr><th>Nombre</th><th>RUT</th><th>Licencia vence</th><th>Estado</th></tr></thead>
                <tbody>
                  {lista.map((c) => (
                    <tr key={c.rut}>
                      <td data-titulo="Nombre">{c.nombre}</td>
                      <td data-titulo="RUT">{formatoRut(c.rut)}</td>
                      <td data-titulo="Licencia vence">{fechaCorta(c.venceLicencia)}</td>
                      <td data-titulo="Estado"><span className={`estado-licencia ${c.estado.replace(' ', '-')}`}>{c.estado}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <form className="panel" onSubmit={registrar}>
          <h2>Registrar conductor</h2>
          {CAMPOS.map(([nombre, etiqueta, { opciones, ...extra }]) => (
            <label key={nombre}>
              {etiqueta}
              {opciones ? (
                <select name={nombre} required defaultValue="" aria-invalid={Boolean(errores[nombre])}>
                  <option value="" disabled>Elegir</option>
                  {opciones.map((o) => <option key={o}>{o}</option>)}
                </select>
              ) : (
                <input name={nombre} required aria-invalid={Boolean(errores[nombre])} {...extra} />
              )}
              {errores[nombre] && <span className="error-campo">{errores[nombre]}</span>}
            </label>
          ))}
          {aviso && <p className="aviso error" role="alert">{aviso}</p>}
          <button className="boton">Registrar conductor</button>
        </form>
      </div>
    </>
  );
}
