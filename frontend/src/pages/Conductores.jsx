import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api.js';
import { conFormato, formatoCorreo, formatoNombre, formatoRut } from '../services/formato.js';

const CAMPOS = [
  ['rut', 'RUT', formatoRut, { placeholder: '12.345.678-5' }],
  ['nombre', 'Nombre y apellido', formatoNombre, { autoCapitalize: 'words' }],
  ['correo', 'Correo', formatoCorreo, { inputMode: 'email', placeholder: 'nombre@dominio.cl' }],
];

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
      setExito('Conductor registrado.');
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
          <p>Se guardan solo mientras el servidor esté encendido, hasta conectar Oracle</p>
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
                <thead><tr><th>Nombre</th><th>RUT</th><th>Correo</th></tr></thead>
                <tbody>
                  {lista.map((c) => (
                    <tr key={c.rut}>
                      <td data-titulo="Nombre">{c.nombre}</td>
                      <td data-titulo="RUT">{formatoRut(c.rut)}</td>
                      <td data-titulo="Correo">{c.correo}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <form className="panel" onSubmit={registrar}>
          <h2>Registrar conductor</h2>
          {CAMPOS.map(([nombre, etiqueta, formato, extra]) => (
            <label key={nombre}>
              {etiqueta}
              <input name={nombre} required aria-invalid={Boolean(errores[nombre])} {...extra} {...conFormato(formato)} />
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
