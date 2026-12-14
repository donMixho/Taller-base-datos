// Formato mientras se escribe. La validación que manda está en el backend.

// Solo dígitos; la K se admite únicamente como dígito verificador (después del guion).
export function formatoRut(valor) {
  const limpio = valor.toUpperCase().replace(/[^0-9K]/g, '').replace(/K(?=.)/g, '').slice(0, 9);
  if (limpio.length < 2) return limpio.replace('K', '');
  const cuerpo = limpio.slice(0, -1).replace(/\B(?=(\d{3})+$)/g, '.');
  return `${cuerpo}-${limpio.slice(-1)}`;
}

export const formatoNombre = (valor) =>
  valor
    .replace(/[^\p{L} '-]/gu, '')
    .replace(/^ +| (?= )/g, '')
    .toLocaleLowerCase('es')
    .replace(/(^|[ '-])\p{L}/gu, (l) => l.toLocaleUpperCase('es'));

// En lugares solo se sube la primera letra: pueden llevar números ("Ruta 5").
export const formatoLugar = (valor) =>
  valor.replace(/\|/g, '').replace(/(^| )\p{L}/gu, (l) => l.toLocaleUpperCase('es'));

export const formatoFrase = (valor) =>
  valor.replace(/^\s+/, '').replace(/ {2,}/g, ' ').replace(/^\p{L}/u, (l) => l.toLocaleUpperCase('es'));

export const formatoCorreo = (valor) => valor.replace(/\s/g, '').toLowerCase();
export const formatoPatente = (valor) => valor.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
export const soloDigitos = (valor) => valor.replace(/\D/g, '').slice(0, 9);

// Uso: <input {...conFormato(formatoRut)} />
export const conFormato = (formato) => ({
  onInput: (e) => {
    const nuevo = formato(e.target.value);
    if (nuevo !== e.target.value) e.target.value = nuevo;
  },
});
