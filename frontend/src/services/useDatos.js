import { useEffect, useState } from 'react';

export function useDatos(pedir) {
  const [estado, setEstado] = useState({ cargando: true });
  useEffect(() => {
    pedir().then(
      (datos) => setEstado({ datos }),
      (e) => setEstado({ error: e.message }),
    );
  }, [pedir]);
  return estado;
}
