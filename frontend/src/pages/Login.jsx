import { useState } from 'react';
import { api } from '../services/api.js';

const DESTINOS = ['Puerto Montt', 'Puerto Varas', 'Frutillar', 'Osorno'];

export default function Login({ alEntrar }) {
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function enviar(e) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    setEnviando(true);
    setError('');
    try {
      const r = await api.login(datos.get('usuario'), datos.get('clave'));
      alEntrar(r.usuario);
    } catch (err) {
      setError(err.message);
      setEnviando(false);
    }
  }

  return (
    <div className="login">
      <section className="login-ruta">
        <p className="marca">Terminal <strong>Puerto Montt</strong></p>
        <ol aria-hidden="true">
          {DESTINOS.map((d) => <li key={d}>{d}</li>)}
        </ol>
      </section>
      <main>
        <form onSubmit={enviar}>
          <h1>Gestión de flujo de buses</h1>
          <label>
            Usuario
            <input name="usuario" autoComplete="username" required />
          </label>
          <label>
            Contraseña
            <input name="clave" type="password" autoComplete="current-password" required />
          </label>
          {error && <p className="aviso error" role="alert">{error}</p>}
          <button className="boton" disabled={enviando}>{enviando ? 'Ingresando…' : 'Ingresar'}</button>
          <p className="ayuda">La cuenta se bloquea al tercer intento fallido.</p>
        </form>
      </main>
    </div>
  );
}
