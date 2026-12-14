# Modelo no relacional: incidencias

```js
{
  patente: 'ABCD12',            // referencia al bus en Oracle (sin clave foránea)
  tipo: 'atraso',               // falla_mecanica | atraso | accidente | otro
  descripcion: 'Corte en la ruta',
  estado: 'abierta',            // abierta | cerrada
  detalle: { minutos: 25 },     // cambia según el tipo
  seguimientos: [ { texto, autor, fecha } ],
  creadaEn, actualizadaEn
}
```

## Por qué en MongoDB

- `detalle` tiene campos distintos por tipo. En Oracle serían columnas casi siempre nulas o una tabla por tipo.
- Los seguimientos se leen siempre junto a la incidencia: van embebidos y no requieren JOIN.

## Diferencias con el modelo relacional

| | Oracle | MongoDB |
|---|---|---|
| Unidad | Fila en una tabla | Documento en una colección |
| Esquema | Fijo (DDL) | Flexible, con validador opcional |
| Relaciones | Claves foráneas y JOIN | Documentos embebidos o referencias |
| Integridad | Restricciones y triggers | La cuida la aplicación y el validador |
| Uso aquí | Buses, conductores, recorridos | Incidencias y su historial |

Límite conocido: MongoDB no comprueba que la patente exista en Oracle.

## Segunda colección: rutas

```js
{ origen: 'Puerto Montt', paradas: ['Puerto Varas', 'Frutillar'], destino: 'Osorno', creadaEn }
```

Las paradas son una lista ordenada que se lee junto con la ruta, por eso van embebidas.
