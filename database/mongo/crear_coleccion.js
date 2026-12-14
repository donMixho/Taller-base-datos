// Ejecutar una vez:  mongosh "mongodb://localhost:27017/terminal_puerto_montt" crear_coleccion.js
db.createCollection('incidencias', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['patente', 'tipo', 'descripcion', 'estado', 'detalle', 'seguimientos', 'creadaEn'],
      properties: {
        patente: { bsonType: 'string' },
        tipo: { enum: ['falla_mecanica', 'atraso', 'accidente', 'otro'] },
        estado: { enum: ['abierta', 'cerrada'] },
        detalle: { bsonType: 'object' },
        seguimientos: { bsonType: 'array' },
        creadaEn: { bsonType: 'date' },
      },
    },
  },
});
db.incidencias.createIndex({ patente: 1, creadaEn: -1 });
