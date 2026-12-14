import { useEffect, useRef } from 'react';

// Una fila por bus; cada bloque es un recorrido. Los huecos y traslapes se ven solos.
// Horario mostrado: provisional, hasta leer el del terminal desde Oracle.
const DESDE = 5;
const HASTA = 23;

const aHoras = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h + m / 60;
};
const posicion = (horas) => ((horas - DESDE) / (HASTA - DESDE)) * 100;
const HORAS = Array.from({ length: (HASTA - DESDE) / 2 + 1 }, (_, i) => DESDE + i * 2);

export default function LineaJornada({ recorridos, esHoy }) {
  const buses = [...new Set(recorridos.map((r) => r.patente))].sort();
  const d = new Date();
  const ahora = d.getHours() + d.getMinutes() / 60;
  const enRango = esHoy && ahora >= DESDE && ahora <= HASTA;

  // En pantallas angostas, abre la línea cerca de la hora actual.
  const caja = useRef(null);
  useEffect(() => {
    const el = caja.current;
    if (enRango) el.scrollLeft = (el.scrollWidth * posicion(ahora)) / 100 - el.clientWidth / 2;
  }, []);

  return (
    <div ref={caja} className="jornada" tabIndex={0} role="region" aria-label="Recorridos del día por bus">
      <div className="jornada-lienzo">
        <div className="eje" aria-hidden="true">
          {HORAS.map((h) => (
            <span key={h} style={{ left: `${posicion(h)}%` }}>{String(h).padStart(2, '0')}:00</span>
          ))}
        </div>
        {buses.map((patente) => (
          <div className="carril" key={patente}>
            <strong>{patente}</strong>
            <ul>
              {recorridos
                .filter((r) => r.patente === patente)
                .sort((a, b) => a.entrada.localeCompare(b.entrada))
                .map((r, i, delBus) => {
                  // La etiqueta puede ocupar hasta el siguiente recorrido; la barra, solo su duración.
                  const inicio = posicion(aHoras(r.entrada));
                  const fin = posicion(aHoras(r.salida));
                  const tope = delBus[i + 1] ? posicion(aHoras(delBus[i + 1].entrada)) : 100;
                  const ancho = Math.max(tope, fin) - inicio;
                  return (
                    <li
                      key={r.id}
                      title={`${r.destino}, entra ${r.entrada}, sale ${r.salida}, ${r.conductor}`}
                      style={{ left: `${inicio}%`, width: `${ancho}%` }}
                    >
                      <i aria-hidden="true" style={{ width: `${((fin - inicio) / ancho) * 100}%` }} />
                      <span>{r.destino}</span>
                      <small>{r.entrada}–{r.salida}</small>
                    </li>
                  );
                })}
              {enRango && <li className="ahora" aria-hidden="true" style={{ left: `${posicion(ahora)}%` }} />}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
