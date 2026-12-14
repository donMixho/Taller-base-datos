const fecha = (iso) => iso.split('-').reverse().join('-');

export default function TablaMantenciones({ buses }) {
  if (!buses.length) return <p className="vacio">No hay buses con la mantención vencida.</p>;
  return (
    <div className="tabla">
      <table>
        <thead>
          <tr><th>Patente</th><th>Última mantención</th><th className="num">Días vencida</th></tr>
        </thead>
        <tbody>
          {buses.map((b) => (
            <tr key={b.patente}>
              <td data-titulo="Patente">{b.patente}</td>
              <td data-titulo="Última mantención">{fecha(b.ultimaMantencion)}</td>
              <td className="num vencida" data-titulo="Días vencida">{b.diasVencida}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
