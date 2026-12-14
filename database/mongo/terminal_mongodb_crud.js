/* =====================================================================
   BDY1103 - Evaluacion Parcial 3
   Modelo de datos no relacional (MongoDB) - Terminal de Puerto Montt
   Como ejecutarlo:
     mongosh "mongodb://localhost:27017" --file terminal_mongodb_crud.js
   (o pegar el contenido en la consola de mongosh / MongoDB Compass)
   Es re-ejecutable: al inicio elimina las colecciones y las vuelve a crear.
   Los datos de ejemplo usan el bus HJKL10, el conductor 10101010-1 y los
   registros 9001 y 9101-9103 de las pruebas T3 y T8 del informe 2.
   Las patentes PQRS20 y TUVW30 y las fichas 2 y 3 son datos de ejemplo.
   ===================================================================== */
db = db.getSiblingDB('terminal_puerto_montt');
/* =====================================================================
   PARTE 0 - MODELO: colecciones con validacion de esquema e indices
   ===================================================================== */
print('\n=== PARTE 0: creacion de colecciones, validadores e indices ===');
['bitacora', 'observaciones_mantenimiento', 'eventos_bus'].forEach(function (c) {
  db.getCollection(c).drop();
});
// --- bitacora: auditoria de cambios con valor anterior y nuevo ---------
db.createCollection('bitacora', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['usuario', 'fecha_hora', 'operacion', 'tabla', 'registro_id'],
      properties: {
        usuario:     { bsonType: 'string', minLength: 1 },
        fecha_hora:  { bsonType: 'date' },
        operacion:   { enum: ['INSERT', 'UPDATE', 'DELETE'] },
        tabla:       { bsonType: 'string', minLength: 1 },
        registro_id: { bsonType: 'number' },
        bus: {
          bsonType: 'object',
          required: ['patente'],
          properties: { patente: { bsonType: 'string', pattern: '^[A-Z0-9]{6}$' } }
        },
        antes:   { bsonType: 'object' },
        despues: { bsonType: 'object' }
      }
    }
  },
  validationLevel: 'strict',
  validationAction: 'error'
});
db.bitacora.createIndex({ 'bus.patente': 1, fecha_hora: -1 });
db.bitacora.createIndex({ tabla: 1, registro_id: 1 });
// --- observaciones_mantenimiento: ficha de mantencion + observaciones --
db.createCollection('observaciones_mantenimiento', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['ficha_id', 'patente', 'fecha_revision', 'fecha_vencimiento', 'observaciones'],
      properties: {
        ficha_id:          { bsonType: 'number' },
        patente:           { bsonType: 'string', pattern: '^[A-Z0-9]{6}$' },
        fecha_revision:    { bsonType: 'date' },
        fecha_vencimiento: { bsonType: 'date' },
        planta_revision:   { bsonType: 'string' },
        observaciones: {
          bsonType: 'array',
          items: {
            bsonType: 'object',
            required: ['fecha', 'autor', 'tipo', 'texto'],
            properties: {
              fecha:    { bsonType: 'date' },
              autor:    { bsonType: 'string' },
              tipo:     { enum: ['preventiva', 'correctiva'] },
              texto:    { bsonType: 'string', minLength: 1 },
              resuelta: { bsonType: 'bool' }
            }
          }
        }
      }
    }
  },
  validationLevel: 'strict',
  validationAction: 'error'
});
db.observaciones_mantenimiento.createIndex({ patente: 1 },   { unique: true });
db.observaciones_mantenimiento.createIndex({ ficha_id: 1 },  { unique: true });
// --- eventos_bus: telemetria de forma variable (GPS, sensores) ---------
db.createCollection('eventos_bus', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['patente', 'tipo', 'timestamp', 'datos'],
      properties: {
        patente:   { bsonType: 'string', pattern: '^[A-Z0-9]{6}$' },
        tipo:      { bsonType: 'string', minLength: 1 },
        timestamp: { bsonType: 'date' },
        datos:     { bsonType: 'object' }
      }
    }
  },
  validationLevel: 'strict',
  validationAction: 'error'
});
db.eventos_bus.createIndex({ patente: 1, timestamp: -1 });
db.eventos_bus.createIndex({ tipo: 1 });
print('Colecciones creadas: ' + db.getCollectionNames().join(', '));
/* =====================================================================
   PARTE 1 - CREATE (insertOne / insertMany)
   ===================================================================== */
print('\n=== C1: insertOne en bitacora (cambio de carril de salida 2 -> 3, registro 9101) ===');
printjson(db.bitacora.insertOne({
  usuario: 'app_terminal',
  fecha_hora: ISODate('2026-12-10T15:00:00Z'),
  operacion: 'UPDATE',
  tabla: 'Registro_Recorrido_Bus',
  registro_id: 9101,
  bus: { patente: 'HJKL10' },
  antes:   { carril_salida: 2 },
  despues: { carril_salida: 3 }
}));
print('\n=== C2: insertMany en bitacora (registros 9102 y 9103 y el INSERT 9001) ===');
printjson(db.bitacora.insertMany([
  {
    usuario: 'app_terminal',
    fecha_hora: ISODate('2026-12-01T09:00:00Z'),
    operacion: 'INSERT',
    tabla: 'Registro_Recorrido_Bus',
    registro_id: 9001,
    bus: { patente: 'HJKL10' },
    despues: {
      fecha_recorrido: ISODate('2026-12-01T00:00:00Z'),
      conductor_rut: '10101010-1',
      carril_entrada: 1, carril_salida: 2,
      horario_entrada: 97, horario_salida: 99
    }
  },
  {
    usuario: 'app_terminal',
    fecha_hora: ISODate('2026-12-10T15:00:01Z'),
    operacion: 'UPDATE',
    tabla: 'Registro_Recorrido_Bus',
    registro_id: 9102,
    bus: { patente: 'HJKL10' },
    antes:   { carril_salida: 2 },
    despues: { carril_salida: 3 }
  },
  {
    usuario: 'app_terminal',
    fecha_hora: ISODate('2026-12-10T15:00:02Z'),
    operacion: 'UPDATE',
    tabla: 'Registro_Recorrido_Bus',
    registro_id: 9103,
    bus: { patente: 'HJKL10' },
    antes:   { carril_salida: 2 },
    despues: { carril_salida: 3 }
  }
]));
print('\n=== C3: insertMany en observaciones_mantenimiento (fichas de HJKL10 y PQRS20) ===');
printjson(db.observaciones_mantenimiento.insertMany([
  {
    ficha_id: 1,
    patente: 'HJKL10',
    fecha_revision: ISODate('2026-06-15T00:00:00Z'),
    fecha_vencimiento: ISODate('2027-06-30T00:00:00Z'),
    planta_revision: 'Planta Puerto Montt',
    observaciones: [
      { fecha: ISODate('2026-06-15T10:00:00Z'), autor: 'inspector_01', tipo: 'preventiva',
        texto: 'Revision de frenos y neumaticos sin hallazgos.' },
      { fecha: ISODate('2026-06-15T10:30:00Z'), autor: 'inspector_01', tipo: 'correctiva',
        texto: 'Luz trasera izquierda defectuosa; se solicita reemplazo.', resuelta: false }
    ]
  },
  {
    ficha_id: 2,
    patente: 'PQRS20',
    fecha_revision: ISODate('2025-12-15T00:00:00Z'),
    fecha_vencimiento: ISODate('2026-12-15T00:00:00Z'),
    planta_revision: 'Planta Puerto Montt',
    observaciones: [
      { fecha: ISODate('2025-12-15T11:00:00Z'), autor: 'inspector_02', tipo: 'correctiva',
        texto: 'Fuga leve de aceite en el motor.', resuelta: false }
    ]
  }
]));
print('\n=== C4: insertMany en eventos_bus (documentos con campos distintos segun el tipo) ===');
printjson(db.eventos_bus.insertMany([
  { patente: 'HJKL10', tipo: 'gps', timestamp: ISODate('2026-11-30T14:00:00Z'),
    datos: { lat: -41.4717, lon: -72.9411, velocidad_kmh: 0 } },
  { patente: 'HJKL10', tipo: 'temperatura_motor', timestamp: ISODate('2026-11-30T14:05:00Z'),
    datos: { celsius: 92.5, umbral_celsius: 105 } },
  { patente: 'HJKL10', tipo: 'apertura_puertas', timestamp: ISODate('2026-12-02T08:10:00Z'),
    datos: { puerta: 'delantera', abierta: true, carril: 2 } },
  { patente: 'HJKL10', tipo: 'gps', timestamp: ISODate('2026-12-02T08:12:00Z'),
    datos: { lat: -41.4720, lon: -72.9400, velocidad_kmh: 18 } },
  { patente: 'PQRS20', tipo: 'temperatura_motor', timestamp: ISODate('2026-12-02T09:00:00Z'),
    datos: { celsius: 108.2, umbral_celsius: 105 } }
]));
/* =====================================================================
   PARTE 2 - READ (find / findOne / aggregate)
   ===================================================================== */
print('\n=== R1: historial del bus HJKL10 (mas reciente primero, con proyeccion) ===');
printjson(db.bitacora.find(
  { 'bus.patente': 'HJKL10' },
  { _id: 0, registro_id: 1, operacion: 1, fecha_hora: 1, antes: 1, despues: 1 }
).sort({ fecha_hora: -1 }).toArray());
print('\n=== R2: findOne del registro 9101 en la bitacora ===');
printjson(db.bitacora.findOne({ tabla: 'Registro_Recorrido_Bus', registro_id: 9101 }));
print('\n=== R3: operaciones por tipo (aggregate con $match, $group y $sort) ===');
printjson(db.bitacora.aggregate([
  { $match: { tabla: 'Registro_Recorrido_Bus' } },
  { $group: { _id: '$operacion', total: { $sum: 1 } } },
  { $sort: { _id: 1 } }
]).toArray());
print('\n=== R4: buses con observaciones correctivas sin resolver ($elemMatch) ===');
printjson(db.observaciones_mantenimiento.find(
  { observaciones: { $elemMatch: { tipo: 'correctiva', resuelta: false } } },
  { _id: 0, patente: 1, ficha_id: 1 }
).toArray());
print('\n=== R5: alertas de temperatura del motor sobre 100 C (campo anidado datos.celsius) ===');
printjson(db.eventos_bus.find(
  { tipo: 'temperatura_motor', 'datos.celsius': { $gt: 100 } },
  { _id: 0, patente: 1, timestamp: 1, 'datos.celsius': 1 }
).toArray());
print('\n=== R6: cantidad de eventos por tipo ===');
printjson(db.eventos_bus.aggregate([
  { $group: { _id: '$tipo', total: { $sum: 1 } } },
  { $sort: { total: -1, _id: 1 } }
]).toArray());
/* =====================================================================
   PARTE 3 - UPDATE (updateOne / updateMany / upsert / arrayFilters)
   ===================================================================== */
print('\n=== U1: updateOne con $push y $set (nueva observacion y nuevo vencimiento de HJKL10) ===');
printjson(db.observaciones_mantenimiento.updateOne(
  { patente: 'HJKL10' },
  {
    $push: { observaciones: {
      fecha: ISODate('2026-12-05T09:00:00Z'), autor: 'inspector_01', tipo: 'preventiva',
      texto: 'Cambio de aceite y filtros realizado.'
    } },
    $set: { fecha_vencimiento: ISODate('2027-12-31T00:00:00Z') }
  }
));
print('\n=== U2: updateMany en bitacora (marcar como revisados los UPDATE; antes/despues no se tocan) ===');
printjson(db.bitacora.updateMany(
  { tabla: 'Registro_Recorrido_Bus', operacion: 'UPDATE' },
  { $set: { revisado: true, revisado_por: 'auditor_terminal' } }
));
print('\n=== U3: updateOne con upsert (crea la ficha de TUVW30 si no existe) ===');
printjson(db.observaciones_mantenimiento.updateOne(
  { patente: 'TUVW30' },
  { $setOnInsert: {
      ficha_id: 3,
      fecha_revision: ISODate('2026-11-20T00:00:00Z'),
      fecha_vencimiento: ISODate('2027-05-20T00:00:00Z'),
      planta_revision: 'Planta Puerto Montt',
      observaciones: []
  } },
  { upsert: true }
));
print('\n=== U4: updateMany con arrayFilters (marcar resueltas las observaciones correctivas) ===');
printjson(db.observaciones_mantenimiento.updateMany(
  { 'observaciones.tipo': 'correctiva' },
  { $set: { 'observaciones.$[o].resuelta': true } },
  { arrayFilters: [{ 'o.tipo': 'correctiva' }] }
));
print('Correctivas pendientes despues de U4: ' + db.observaciones_mantenimiento.countDocuments(
  { observaciones: { $elemMatch: { tipo: 'correctiva', resuelta: false } } }));
print('\n=== U5: updateMany en eventos_bus (marcar como procesados los eventos GPS) ===');
printjson(db.eventos_bus.updateMany(
  { tipo: 'gps' },
  { $set: { procesado: true } }
));
/* =====================================================================
   PARTE 4 - DELETE (deleteMany / deleteOne)
   ===================================================================== */
print('\n=== D1: deleteMany en eventos_bus (retencion: eventos anteriores al 01-12-2026) ===');
printjson(db.eventos_bus.deleteMany({ timestamp: { $lt: ISODate('2026-12-01T00:00:00Z') } }));
print('Eventos restantes: ' + db.eventos_bus.countDocuments({}));
print('\n=== D2: deleteOne en observaciones_mantenimiento (ficha de prueba de TUVW30) ===');
printjson(db.observaciones_mantenimiento.deleteOne({ patente: 'TUVW30' }));
print('Fichas restantes: ' + db.observaciones_mantenimiento.countDocuments({}));
print('\n(La bitacora no tiene operacion de borrado: es un registro de auditoria que solo se agrega.)');
/* =====================================================================
   PARTE 5 - PRUEBAS NEGATIVAS (la base rechaza datos invalidos)
   ===================================================================== */
print('\n=== V1: operacion fuera del catalogo. Esperado: error 121 (Document failed validation) ===');
try {
  db.bitacora.insertOne({
    usuario: 'app_terminal', fecha_hora: ISODate('2026-12-11T10:00:00Z'),
    operacion: 'MODIFICAR', tabla: 'Registro_Recorrido_Bus', registro_id: 9104
  });
  print('ERROR: el documento invalido fue aceptado');
} catch (e) {
  print('ESPERADO -> codigo ' + e.code + ': ' + e.message);
}
print('\n=== V2: ficha_id duplicado. Esperado: error 11000 (E11000 duplicate key) ===');
try {
  db.observaciones_mantenimiento.insertOne({
    ficha_id: 1, patente: 'ZZZZ99',
    fecha_revision: ISODate('2026-12-01T00:00:00Z'),
    fecha_vencimiento: ISODate('2027-12-01T00:00:00Z'),
    observaciones: []
  });
  print('ERROR: el documento duplicado fue aceptado');
} catch (e) {
  print('ESPERADO -> codigo ' + e.code + ': ' + e.message);
}
print('\n=== V3: patente con formato invalido. Esperado: error 121 ===');
try {
  db.eventos_bus.insertOne({
    patente: 'ABC', tipo: 'gps', timestamp: ISODate('2026-12-03T10:00:00Z'),
    datos: { lat: -41.47, lon: -72.94 }
  });
  print('ERROR: el documento invalido fue aceptado');
} catch (e) {
  print('ESPERADO -> codigo ' + e.code + ': ' + e.message);
}
print('\n=== FIN DEL SCRIPT ===');
