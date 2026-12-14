// Rutas en MongoDB: las paradas son un arreglo ordenado dentro del mismo documento.
import { obtenerDb } from './conexion.js';

const coleccion = async () => (await obtenerDb()).collection('rutas');

export async function listar() {
  return (await coleccion()).find({}).sort({ creadaEn: -1 }).limit(100).toArray();
}

export async function crear(datos) {
  const documento = { ...datos, creadaEn: new Date() };
  const { insertedId } = await (await coleccion()).insertOne(documento);
  return { ...documento, _id: insertedId };
}

export async function buscar(id) {
  const { ObjectId } = await import('mongodb');
  return (await coleccion()).findOne({ _id: new ObjectId(id) });
}

export async function eliminar(id) {
  const { ObjectId } = await import('mongodb');
  const { deletedCount } = await (await coleccion()).deleteOne({ _id: new ObjectId(id) });
  return deletedCount === 1;
}
