// Envuelve una sección: muestra carga o error antes del contenido.
export default function Estado({ cargando, error, children }) {
  if (cargando) return <div className="esqueleto" role="status" aria-label="Cargando" />;
  if (error) return <p className="aviso error" role="alert">{error}</p>;
  return children();
}
