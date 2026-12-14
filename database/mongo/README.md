# MongoDB

Base `terminal_puerto_montt`. Oracle guarda la operación (buses, conductores, recorridos); MongoDB guarda
los datos cuya forma varía o que siempre se leen juntos.

## Colecciones

| Colección | Qué guarda | Quién la usa |
|---|---|---|
| `incidencias` | Fallas, atrasos y accidentes, con su seguimiento | La app |
| `rutas` | Origen, paradas y destino de cada ruta | La app |
| `bitacora` | Cambios en los recorridos, con el valor anterior y el nuevo | Script de la Parcial 3 |
| `observaciones_mantenimiento` | Ficha de cada bus con su lista de observaciones | Script de la Parcial 3 |
| `eventos_bus` | Lecturas de sensores: GPS, temperatura, puertas | Script de la Parcial 3 |

La app no llena las tres últimas: son el modelo y las pruebas CRUD del informe, con datos de ejemplo.

## Ejecutar la demostración

`terminal_mongodb_crud.js` crea las colecciones de la Parcial 3 y ejecuta sus 20 pruebas.
Se puede repetir: borra y vuelve a crear **solo esas tres colecciones**.

Con el contenedor encendido, desde la carpeta del proyecto:

```powershell
docker cp database/mongo/terminal_mongodb_crud.js terminal-mongo:/tmp/
docker exec terminal-mongo mongosh --quiet --file /tmp/terminal_mongodb_crud.js
```

Los mensajes `ESPERADO` (códigos 121 y 11000) son errores provocados a propósito: MongoDB rechaza datos inválidos.

`crear_coleccion.js` es opcional: agrega el validador y el índice de `incidencias`. Se ejecuta igual, pero indicando la base:
`docker exec terminal-mongo mongosh --quiet terminal_puerto_montt --file /tmp/crear_coleccion.js`

## Por qué `incidencias` va en MongoDB

```js
{
  patente: 'HJKL10',            // referencia al bus en Oracle (sin clave foránea)
  tipo: 'atraso',               // falla_mecanica | atraso | accidente | otro
  descripcion: 'Corte en la ruta',
  estado: 'abierta',            // abierta | cerrada
  detalle: { minutos: 25 },     // cambia según el tipo
  seguimientos: [ { texto, autor, fecha } ],
  creadaEn, actualizadaEn
}
```

- `detalle` tiene campos distintos por tipo. En Oracle serían columnas casi siempre nulas o una tabla por tipo.
- Los seguimientos se leen siempre junto a la incidencia: van embebidos y no requieren JOIN.

Límite conocido: MongoDB no comprueba que la patente exista en Oracle.
