# Terminal Puerto Montt · Gestión de flujo de buses

Registro de conductores, rutas, salidas de buses e incidencias. Backend en Node + Express, frontend en React + Vite.

## Flujo del gestor

```mermaid
flowchart LR
  L([Login]) -->|3 fallos| BLQ[Cuenta bloqueada]
  L -->|ok| MENU{{Menú}}
  MENU --> CON[Conductores]
  MENU --> RUT[Rutas]
  MENU --> SAL[Salidas]
  MENU --> INC[Incidencias]
  MENU --> INI[Inicio]

  CON -->|pkg_mantenedores.sp_registrar_conductor| O1[(Oracle)]
  RUT -->|pkg_mantenedores.sp_crear_recorrido| O2[(Oracle · RECORRIDOS)]
  RUT -->|paradas| M1[(MongoDB · rutas)]
  SAL -->|pkg_gestion_terminales.sp_registrar_salida_bus| O3[(Oracle · REGISTRO_RECORRIDO_BUS)]
  INC --> M2[(MongoDB · incidencias)]
  INI -->|consultas| O4[(Oracle)]
```

**Quién valida qué**

| Acción | Dónde se valida | Si falla |
|---|---|---|
| Ingresar | Trigger `TRG_BLOQUEO_LOGIN` (Oracle) | 423, cuenta bloqueada |
| Registrar conductor | `sp_registrar_conductor`: licencia vencida (-20007), RUT repetido (-20008) | 422 / 409 |
| Crear ruta | `sp_crear_recorrido`: destino repetido (-20009). Luego se guardan las paradas en Mongo. Si Mongo falla, Oracle hace ROLLBACK | 409 |
| Borrar ruta | Se borra el recorrido en Oracle y la ruta en Mongo en una sola transacción | 409 si el destino ya tiene salidas (ORA-02292) |
| Registrar salida | `sp_registrar_salida_bus`: licencia (-20001), horario (-20002, -20003), mantención (-20004) | 422 / 409 |

Las salidas toman su ID de la secuencia `seq_registro_recorrido_bus`.
Las incidencias no pasan por Oracle: viven solo en MongoDB.

## Puesta en marcha

1. **Requisitos:** Node 22.12 o superior, Docker Desktop, MongoDB (o Atlas) y Oracle en el contenedor `oracle-docker`.
2. **Archivo `.env`:** `iniciar.bat` lo crea desde `.env.example` y genera `SESSION_SECRET` si falta.
   Si ejecutas a mano, copia `.env.example` como `.env` y define `SESSION_SECRET` (32+ caracteres).
3. **Oracle, una vez, en SQL Developer con el usuario de la app (F5):**
   - `database/oracle/05_login_conductores_rutas.sql`: tablas de usuarios, trigger de bloqueo, `pkg_mantenedores`.
   - `database/oracle/06_secuencia_registro_recorrido.sql`: secuencia de IDs de salidas.
4. **Usuario del gestor:** `cd backend && npm run usuario -- crear gestor` (la clave se pide por teclado; solo se guarda su hash).
5. **Modo de login:** en `.env` deja `AUTH_MODE=oracle`.
   Con `AUTH_MODE=dev` entra el usuario `DEV_USER` / `DEV_PASSWORD`, sin trigger. Solo para pruebas.
6. **Arrancar:** `iniciar.bat`, o `npm run dev` en `backend/` y en `frontend/`. Abrir http://localhost:5173.

Al 3.er intento fallido el trigger bloquea la cuenta y lo anota en `BITACORA_LOGIN`.
Para desbloquear: `npm run usuario -- desbloquear gestor`.

## Dónde está cada cosa

| Qué | Archivo |
|---|---|
| Rutas de la API | `backend/src/routes/` |
| Validaciones y reglas | `backend/src/services/` |
| Consultas y paquetes Oracle | `backend/src/routes/` + `database/oracle/` |
| Rutas e incidencias en Mongo | `backend/src/mongo/` y `database/mongo/` |
| Claves y direcciones | `.env` (no se sube a Git) |

## Pruebas

- Backend: `cd backend && npm test`
- Frontend: `cd frontend && npm test`

## Limitaciones conocidas

- `pkg_gestion_terminales` (con `sp_registrar_salida_bus`) y sus triggers no están en el repositorio: hoy solo existen en Oracle.
- El cierre de sesión se recuerda en memoria: si el backend se reinicia, un token cerrado vuelve a servir hasta que venza (8 h).
- No hay roles: cualquier usuario que ingresa puede editar o borrar todo.
- Mapa opcional: `VITE_GOOGLE_MAPS_KEY` con Maps Embed API, restringida a `http://localhost:5173`. Sin clave, el enlace "Abrir en Google Maps" igual funciona.
