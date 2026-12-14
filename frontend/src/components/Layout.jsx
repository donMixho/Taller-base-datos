import { useEffect } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import Icono from './Icono.jsx';

const SECCIONES = [
  { a: '/', icono: 'jornada', texto: 'Inicio' },
  { a: '/recorridos', icono: 'recorridos', texto: 'Recorridos' },
  { a: '/rutas', icono: 'rutas', texto: 'Rutas' },
  { a: '/conductores', icono: 'conductores', texto: 'Conductores' },
  { a: '/incidencias', icono: 'incidencias', texto: 'Incidencias' },
  { a: '/reportes', icono: 'reportes', texto: 'Reportes' },
];

export default function Layout({ usuario, alSalir }) {
  const { pathname } = useLocation();
  useEffect(() => {
    const seccion = SECCIONES.find((s) => s.a === pathname)?.texto ?? 'Inicio';
    document.title = `${seccion} · Terminal de Puerto Montt`;
  }, [pathname]);

  return (
    <div className="app">
      <aside className="menu">
        <p className="marca">
          Terminal <strong>Puerto Montt</strong>
        </p>
        <nav aria-label="Secciones">
          {SECCIONES.map((s) => (
            <NavLink key={s.a} to={s.a} end>
              <Icono nombre={s.icono} />
              {s.texto}
            </NavLink>
          ))}
        </nav>
        <div className="cuenta">
          <span>{usuario}</span>
          <button type="button" onClick={alSalir}>
            <Icono nombre="salir" />
            Cerrar sesión
          </button>
        </div>
      </aside>
      <main>
        <Outlet />
      </main>
    </div>
  );
}
