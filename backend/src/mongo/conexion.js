// Conexión a MongoDB.
let cliente;

export async function obtenerDb() {
  if (!cliente) {
    const { MongoClient } = await import('mongodb');
    cliente = new MongoClient(process.env.MONGO_URI || 'mongodb://localhost:27017', {
      serverSelectionTimeoutMS: 3000,
    }).connect();
    cliente.catch(() => (cliente = undefined));
  }
  return (await cliente).db(process.env.MONGO_DB || 'terminal_puerto_montt');
}
