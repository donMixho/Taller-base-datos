import { SIN_FILTROS } from '../services/filtros.js';

export default function Filtros({ valores, alCambiar }) {
  const campo = (nombre) => ({
    value: valores[nombre],
    onChange: (e) => alCambiar({ ...valores, [nombre]: e.target.value }),
  });
  return (
    <div className="filtros" role="search">
      <label className="ancho">
        Conductor, patente o destino
        <input type="search" {...campo('texto')} />
      </label>
      <label>
        Fecha
        <input type="date" {...campo('fecha')} />
      </label>
      <label>
        Buscar por hora
        <select {...campo('modo')}>
          <option value="presente">En el terminal</option>
          <option value="entrada">De entrada</option>
          <option value="salida">De salida</option>
        </select>
      </label>
      <label>
        Desde
        <input type="time" {...campo('desde')} />
      </label>
      <label>
        Hasta
        <input type="time" {...campo('hasta')} />
      </label>
      <button type="button" className="boton-texto" onClick={() => alCambiar(SIN_FILTROS)}>Limpiar</button>
    </div>
  );
}
