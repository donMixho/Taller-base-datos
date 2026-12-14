# Gestión de flujo de buses · Terminal de Puerto Montt

Esqueleto: React + Vite (frontend) y Node + Express (backend). Incidencias y rutas usan MongoDB. Recorridos y mantenciones vencidas se leen de Oracle (contenedor `oracle-docker`, variables `ORACLE_*` del `.env`).

## Ejecutar (Node 22.12 o superior)

```powershell
# El archivo .env (claves) debe tener DEV_PASSWORD. Si no existe: copy .env.example .env

# Terminal 1
cd backend
npm install
npm run dev

# Terminal 2
cd frontend
npm install
npm run dev
```

Abrir http://localhost:5173. Usuario y clave: `DEV_USER` y `DEV_PASSWORD` del archivo `.env`.
La cuenta se bloquea al 3.er intento fallido; en modo dev se desbloquea reiniciando el backend.

Pruebas del backend: `cd backend && npm test`

## Login con Oracle (trigger de bloqueo)

1. En SQL Developer, con el usuario de la app, ejecuta `database/oracle/05_login_conductores_rutas.sql` (F5).
   Crea `USUARIO_SISTEMA`, `BITACORA_LOGIN`, el trigger `TRG_BLOQUEO_LOGIN` y el package `PKG_MANTENEDORES`.
2. Crea tu usuario (la clave se pide por teclado y solo se guarda su hash):
   `cd backend && npm run usuario -- crear gestor`
3. En `.env` cambia `AUTH_MODE=oracle` y reinicia el backend.

Al 3.er intento fallido el trigger bloquea la cuenta y lo anota en `BITACORA_LOGIN`.
Para desbloquear: `npm run usuario -- desbloquear gestor` (el trigger registra el DESBLOQUEO).

## Conductores y rutas

- **Conductores**: se guardan en Oracle (`DATOS_CONDUCTOR` + `LICENCIAS_CONDUCTOR`) con `pkg_mantenedores.sp_registrar_conductor`.
  No se aceptan licencias vencidas y quedan disponibles al registrar una salida.
- **Rutas**: al guardar una ruta se crea su destino en `RECORRIDOS` (Oracle) y las paradas en MongoDB con `recorridoId`.
  Si MongoDB falla, Oracle hace ROLLBACK.

## MongoDB

Se necesita un MongoDB encendido (local o Atlas; la dirección va en `MONGO_URI`).
Opcional, una vez, para crear el validador y el índice (requiere `mongosh`):

```powershell
cd database/mongo
mongosh "mongodb://localhost:27017/terminal_puerto_montt" crear_coleccion.js
```

Modelo y justificación: `database/mongo/README.md`.

## Google Maps

El enlace "Abrir en Google Maps" funciona sin clave (en el navegador del teléfono admite hasta 3 paradas).
Para ver el mapa dentro de la app: crear en Google Cloud una clave con **Maps Embed API**,
restringirla a `http://localhost:5173`, ponerla en `VITE_GOOGLE_MAPS_KEY` del `.env` y reiniciar el frontend.

## Dónde está lo de MongoDB

| Qué | Archivo |
|---|---|
| Conexión y CRUD | `backend/src/mongo/` |
| Colección, datos y consultas | `database/mongo/` |
| Dirección y claves | `.env` (no se sube a Git) |

## Qué falta

- DDL, package y triggers en `database/oracle/` (ya existen según EP2).
- Parámetros reales de `sp_registrar_salida_bus` (el formulario de salida es provisional).
- `sp_reporte_mantenciones_vencidas` con `SYS_REFCURSOR`.
- Separar ORA-20002 en dos códigos.
- Cursores, VARRAY, RECORD y una excepción definida por el usuario en PL/SQL.
