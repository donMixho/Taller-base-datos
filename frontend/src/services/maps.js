// Direcciones de Google Maps. El enlace no necesita clave; el mapa incrustado sí.
const conPais = (lugar) => (/chile/i.test(lugar) ? lugar : `${lugar}, Chile`);

function parametros({ origen, paradas, destino }, extra) {
  const p = new URLSearchParams({ ...extra, origin: conPais(origen), destination: conPais(destino) });
  if (paradas.length) p.set('waypoints', paradas.map(conPais).join('|'));
  return p.toString();
}

export const enlaceMaps = (ruta) =>
  `https://www.google.com/maps/dir/?${parametros(ruta, { api: '1', travelmode: 'driving' })}`;

export const mapaIncrustado = (ruta, key) =>
  `https://www.google.com/maps/embed/v1/directions?${parametros(ruta, { key, mode: 'driving', language: 'es' })}`;
