import express from 'express';
import { crearRutasAuth, requiereSesion } from './routes/auth.js';
import recorridos from './routes/recorridos.js';
import reportes from './routes/reportes.js';
import incidencias from './routes/incidencias.js';
import rutas from './routes/rutas.js';
import conductores from './routes/conductores.js';
import { crearRepoMemoria } from './services/usuarios.memoria.js';
import { manejarError } from './services/errores.js';

// Mientras no exista el repositorio de usuarios en Oracle, solo arranca en modo dev.
if (process.env.AUTH_MODE !== 'dev' || process.env.NODE_ENV === 'production') {
  console.error('Falta el login con Oracle. Para desarrollo usa AUTH_MODE=dev en .env');
  process.exit(1);
}
const { DEV_USER, DEV_PASSWORD } = process.env;
if (!DEV_USER || !DEV_PASSWORD) {
  console.error('Define DEV_USER y DEV_PASSWORD en .env (ver .env.example)');
  process.exit(1);
}

const app = express();
app.disable('x-powered-by');
app.use(express.json());

app.use('/api/auth', crearRutasAuth(crearRepoMemoria(DEV_USER, DEV_PASSWORD)));
app.use('/api/recorridos', requiereSesion, recorridos);
app.use('/api/reportes', requiereSesion, reportes);
app.use('/api/incidencias', requiereSesion, incidencias);
app.use('/api/rutas', requiereSesion, rutas);
app.use('/api/conductores', requiereSesion, conductores);
app.use(manejarError);

const puerto = Number(process.env.PORT) || 3000;
app.listen(puerto, '127.0.0.1', () => console.log(`API en http://localhost:${puerto}`));
