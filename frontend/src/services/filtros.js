// Filtros de recorridos. "presente" busca quién estaba en el terminal durante la franja.
export const SIN_FILTROS = { texto: '', fecha: '', modo: 'presente', desde: '', hasta: '' };

const plano = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export function filtrar(recorridos, { texto, fecha, modo, desde, hasta }) {
  const buscado = plano(texto.trim());
  return recorridos.filter((r) => {
    if (fecha && r.fecha !== fecha) return false;
    if (buscado && !plano(`${r.conductor} ${r.patente} ${r.destino}`).includes(buscado)) return false;
    if (modo === 'presente') {
      const salida = r.salida < r.entrada ? '24:00' : r.salida; // cruza la medianoche
      return (!desde || salida >= desde) && (!hasta || r.entrada <= hasta);
    }
    return (!desde || r[modo] >= desde) && (!hasta || r[modo] <= hasta);
  });
}
