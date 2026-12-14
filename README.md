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
- Repositorio de usuarios en Oracle con la misma interfaz que `services/usuarios.memoria.js`.
- Parámetros reales de `sp_registrar_salida_bus` (el formulario de salida es provisional).
- `sp_reporte_mantenciones_vencidas` con `SYS_REFCURSOR`.
- Separar ORA-20002 en dos códigos.
- Cursores, VARRAY, RECORD y una excepción definida por el usuario en PL/SQL.
