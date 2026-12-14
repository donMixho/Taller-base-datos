// DATOS DE EJEMPLO. Se borran cuando las rutas lean desde Oracle.
export const recorridos = [
  { id: 1, patente: 'EJEM01', conductor: 'Conductor A', destino: 'Puerto Varas', salida: '06:30', llegada: '07:15' },
  { id: 2, patente: 'EJEM01', conductor: 'Conductor A', destino: 'Frutillar', salida: '09:00', llegada: '10:10' },
  { id: 3, patente: 'EJEM02', conductor: 'Conductor B', destino: 'Osorno', salida: '07:45', llegada: '09:30' },
  { id: 4, patente: 'EJEM02', conductor: 'Conductor B', destino: 'Osorno', salida: '15:00', llegada: '16:45' },
  { id: 5, patente: 'EJEM03', conductor: 'Conductor C', destino: 'Ancud', salida: '11:20', llegada: '13:50' },
  { id: 6, patente: 'EJEM04', conductor: 'Conductor D', destino: 'Calbuco', salida: '18:10', llegada: '19:25' },
];

export const mantencionesVencidas = [
  { patente: 'EJEM05', ultimaMantencion: '2026-05-02', diasVencida: 42 },
  { patente: 'EJEM06', ultimaMantencion: '2026-06-01', diasVencida: 12 },
];
