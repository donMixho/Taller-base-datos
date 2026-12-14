import { Router } from 'express';
import { iniciarSesion } from '../services/auth.js';
import { crearToken, leerToken, cerrarSesion, DURACION_MS } from '../services/sesion.js';

const COOKIE = 'sesion';
const opciones = { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production' };

const tokenDe = (req) => new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`).exec(req.headers.cookie || '')?.[1];

export function requiereSesion(req, res, next) {
  const sesion = leerToken(tokenDe(req));
  if (!sesion) return res.status(401).json({ mensaje: 'Inicia sesión para continuar.' });
  req.usuario = sesion.usuario;
  next();
}

export function crearRutasAuth(repo) {
  const router = Router();

  router.post('/login', async (req, res) => {
    const { usuario, clave } = req.body ?? {};
    if (typeof usuario !== 'string' || typeof clave !== 'string' || !usuario || !clave || usuario.length > 50 || clave.length > 100) {
      return res.status(400).json({ mensaje: 'Escribe usuario y contraseña.' });
    }
    const r = await iniciarSesion(repo, usuario, clave);
    if (r.estado === 'bloqueado') {
      return res.status(423).json({ mensaje: 'Cuenta bloqueada por 3 intentos fallidos.' });
    }
    if (r.estado !== 'ok') return res.status(401).json({ mensaje: 'Usuario o contraseña incorrectos.' });
    res.cookie(COOKIE, crearToken(r.usuario), { ...opciones, maxAge: DURACION_MS });
    res.json({ usuario: r.usuario });
  });

  router.post('/logout', (req, res) => {
    cerrarSesion(tokenDe(req));
    res.clearCookie(COOKIE, opciones);
    res.status(204).end();
  });

  router.get('/sesion', requiereSesion, (req, res) => res.json({ usuario: req.usuario }));

  return router;
}
