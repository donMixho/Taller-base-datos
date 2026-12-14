import { useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import Login from './pages/Login.jsx';
import Inicio from './pages/Inicio.jsx';
import Recorridos from './pages/Recorridos.jsx';
import Reportes from './pages/Reportes.jsx';
import Incidencias from './pages/Incidencias.jsx';
import Rutas from './pages/Rutas.jsx';
import Conductores from './pages/Conductores.jsx';
import { api } from './services/api.js';

export default function App() {
  const [usuario, setUsuario] = useState(undefined); // undefined = comprobando

  useEffect(() => {
    api.sesion().then((r) => setUsuario(r.usuario), () => setUsuario(null));
    const expirar = () => setUsuario(null);
    window.addEventListener('sesion-expirada', expirar);
    return () => window.removeEventListener('sesion-expirada', expirar);
  }, []);

  if (usuario === undefined) return <p className="cargando-app">Cargando…</p>;
  if (!usuario) return <Login alEntrar={setUsuario} />;

  const salir = () => api.logout().finally(() => setUsuario(null));

  return (
    <Routes>
      <Route element={<Layout usuario={usuario} alSalir={salir} />}>
        <Route index element={<Inicio />} />
        <Route path="recorridos" element={<Recorridos />} />
        <Route path="rutas" element={<Rutas />} />
        <Route path="conductores" element={<Conductores />} />
        <Route path="incidencias" element={<Incidencias />} />
        <Route path="reportes" element={<Reportes />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
