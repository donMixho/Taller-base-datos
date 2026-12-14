// CRUD sobre la colección "incidencias". "patente" apunta al bus guardado en Oracle.
import { obtenerDb } from './conexion.js';

const coleccion = async () => (await obtenerDb()).collection('incidencias');
const porId = async (id) => {
  const { ObjectId } = await import('mongodb');
  return { _id: new ObjectId(id) };
};

export async function listar(filtro) {
  return (await coleccion()).find(filtro).sort({ creadaEn: -1 }).limit(100).toArray();
}

export async function crear(datos) {
  const documento = { ...datos, seguimientos: [], creadaEn: new Date(), actualizadaEn: new Date() };
  const { insertedId } = await (await coleccion()).insertOne(documento);
  return { ...documento, _id: insertedId };
}

export async function buscar(id) {
  return (await coleccion()).findOne(await porId(id));
}

export async function actualizar(id, datos) {
  return (await coleccion()).findOneAndUpdate(
    await porId(id),
    { $set: { ...datos, actualizadaEn: new Date() } },
    { returnDocument: 'after' },
  );
}

// $push agrega al arreglo embebido sin reescribir el documento completo.
export async function agregarSeguimiento(id, seguimiento) {
  return (await coleccion()).findOneAndUpdate(
    await porId(id),
    { $push: { seguimientos: seguimiento }, $set: { actualizadaEn: new Date() } },
    { returnDocument: 'after' },
  );
}

export async function eliminar(id) {
  const { deletedCount } = await (await coleccion()).deleteOne(await porId(id));
  return deletedCount === 1;
}
