import express from 'express';
import { crearRutasAuth, requiereSesion } from './routes/auth.js';
import recorridos from './routes/recorridos.js';
import reportes from './routes/reportes.js';
import incidencias from './routes/incidencias.js';
import rutas from './routes/rutas.js';
import conductores from './routes/conductores.js';
import { crearRepoMemoria } from './services/usuarios.memoria.js';
import { crearRepoOracle } from './services/usuarios.oracle.js';
import { manejarError } from './services/errores.js';
import { LARGO_MINIMO_SECRETO } from './services/sesion.js';

if ((process.env.SESSION_SECRET ?? '').length < LARGO_MINIMO_SECRETO) {
  console.error(`Define SESSION_SECRET (${LARGO_MINIMO_SECRETO}+ caracteres) en .env. iniciar.bat lo genera solo.`);
  process.exit(1);
}

// AUTH_MODE=oracle: usuarios en USUARIO_SISTEMA; el bloqueo al 3.er fallo lo hace el trigger TRG_BLOQUEO_LOGIN.
// AUTH_MODE=dev: un usuario en memoria (DEV_USER/DEV_PASSWORD) que imita al trigger. Solo para desarrollo.
function elegirRepoUsuarios() {
  const modo = process.env.AUTH_MODE;
  if (modo === 'oracle') {
    console.log('Login con Oracle (trigger trg_bloqueo_login).');
    return crearRepoOracle();
  }
  if (modo === 'dev' && process.env.NODE_ENV !== 'production') {
    const { DEV_USER, DEV_PASSWORD } = process.env;
    if (!DEV_USER || !DEV_PASSWORD) {
      console.error('Define DEV_USER y DEV_PASSWORD en .env (ver .env.example)');
      process.exit(1);
    }
    console.warn('AVISO: login de desarrollo en memoria; el trigger de Oracle NO participa.');
    return crearRepoMemoria(DEV_USER, DEV_PASSWORD);
  }
  console.error('Define AUTH_MODE=oracle (o AUTH_MODE=dev solo para desarrollo) en .env');
  process.exit(1);
}
const repoUsuarios = elegirRepoUsuarios();

const app = express();
app.disable('x-powered-by');
app.use(express.json());

app.use('/api/auth', crearRutasAuth(repoUsuarios));
app.use('/api/recorridos', requiereSesion, recorridos);
app.use('/api/reportes', requiereSesion, reportes);
app.use('/api/incidencias', requiereSesion, incidencias);
app.use('/api/rutas', requiereSesion, rutas);
app.use('/api/conductores', requiereSesion, conductores);
app.use(manejarError);

const puerto = Number(process.env.PORT) || 3000;
app.listen(puerto, '127.0.0.1', () => console.log(`API en http://localhost:${puerto}`));
