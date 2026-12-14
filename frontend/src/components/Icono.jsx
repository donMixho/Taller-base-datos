const TRAZOS = {
  jornada: 'M4 6h9M4 12h16M4 18h12',
  recorridos: 'M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm12-10a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM8 17h7a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h7',
  reportes: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7',
  incidencias: 'M12 4 3 20h18L12 4Zm0 6v4m0 3v.01',
  rutas: 'M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11Zm0-8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
  conductores: 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21c0-4 3.5-6 8-6s8 2 8 6',
  salir: 'M14 4H5v16h9M10 12h11m-4-4 4 4-4 4',
};

export default function Icono({ nombre }) {
  return (
    <svg className="icono" viewBox="0 0 24 24" aria-hidden="true">
      <path d={TRAZOS[nombre]} />
    </svg>
  );
}
