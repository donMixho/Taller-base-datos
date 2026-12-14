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
  MENU --> REP[Reportes]
  REP -->|pkg_reportes| O5[(Oracle)]
```

**Quién valida qué**

| Acción | Dónde se valida | Si falla |
|---|---|---|
| Ingresar | Trigger `TRG_BLOQUEO_LOGIN` (Oracle) | 423, cuenta bloqueada |
| Registrar conductor | `sp_registrar_conductor`: licencia vencida (-20007), RUT repetido (-20008) | 422 / 409 |
| Crear ruta | `sp_crear_recorrido`: destino repetido (-20009). Luego se guardan las paradas en Mongo. Si Mongo falla, Oracle hace ROLLBACK | 409 |
| Borrar ruta | Se borra el recorrido en Oracle y la ruta en Mongo en una sola transacción | 409 si el destino ya tiene salidas (ORA-02292) |
| Registrar salida | `sp_registrar_salida_bus`: licencia (-20001) y mantención (-20002). Triggers: orden de las horas (-20002), traslape (-20003) y horario del terminal, 05:00 a 23:55 (-20004) | 422 / 409 |

Las salidas toman su ID de la secuencia `seq_registro_recorrido_bus`.
Las incidencias no pasan por Oracle: viven solo en MongoDB.

## Evidencias

Capturas de la app y de los scripts de `database/`, tomadas el 14-12-2026 sobre una copia temporal
de la base con los datos de ejemplo. Haz clic en cada sección para verlas.

![Inicio: salidas del día, incidencias y mantenciones](evidencias-capturas/09-inicio.png)

<details>
<summary><b>Login y bloqueo de cuenta</b></summary>

**Ingreso del gestor**

![Ingreso del gestor](evidencias-capturas/01-login.png)

**Tercer intento fallido: TRG_BLOQUEO_LOGIN bloquea la cuenta**

![Tercer intento fallido: TRG_BLOQUEO_LOGIN bloquea la cuenta](evidencias-capturas/02-cuenta-bloqueada.png)

</details>

<details>
<summary><b>Conductores y rutas</b></summary>

**Datos inválidos: cada campo muestra su error**

![Datos inválidos: cada campo muestra su error](evidencias-capturas/03-conductor-errores.png)

**Conductor registrado con PKG_MANTENEDORES**

![Conductor registrado con PKG_MANTENEDORES](evidencias-capturas/04-conductor-registrado.png)

**Ruta guardada en Oracle y MongoDB**

![Ruta guardada en Oracle y MongoDB](evidencias-capturas/05-ruta-guardada.png)

</details>

<details>
<summary><b>Salidas de buses</b></summary>

**Salida registrada con PKG_GESTION_TERMINALES**

![Salida registrada con PKG_GESTION_TERMINALES](evidencias-capturas/06-salida-registrada.png)

**Mismo bus a la misma hora: el trigger de traslape lo rechaza**

![Mismo bus a la misma hora: el trigger de traslape lo rechaza](evidencias-capturas/07-salida-traslape.png)

</details>

<details>
<summary><b>MongoDB</b></summary>

**Incidencia con su seguimiento**

![Incidencia con su seguimiento](evidencias-capturas/08-incidencia.png)

**Parcial 3: pruebas CRUD y validaciones de MongoDB**

![Parcial 3: pruebas CRUD y validaciones de MongoDB](evidencias-capturas/17-mongodb-crud.png)

</details>

<details>
<summary><b>Reportes</b></summary>

**Mantenciones vencidas y viajes por conductor, con PKG_REPORTES**

![Mantenciones vencidas y viajes por conductor, con PKG_REPORTES](evidencias-capturas/14-reportes.png)

</details>

<details>
<summary><b>PL/SQL en vivo</b></summary>

**Compilación de paquetes y triggers**

![Compilación de paquetes y triggers](evidencias-capturas/10-plsql-compilacion.png)

**Parcial 2: pruebas T1 a T10 del package y los triggers**

![Parcial 2: pruebas T1 a T10 del package y los triggers](evidencias-capturas/11-plsql-salidas.png)

**Conductores y recorridos**

![Conductores y recorridos](evidencias-capturas/12-plsql-mantenedores.png)

**Bloqueo, desbloqueo y bitácora**

![Bloqueo, desbloqueo y bitácora](evidencias-capturas/13-plsql-login.png)

**RECORD, VARRAY, cursores y bucles anidados**

![RECORD, VARRAY, cursores y bucles anidados](evidencias-capturas/15-plsql-reportes.png)

**Parcial 1: reporte mensual con cursores anidados, VARRAY y excepciones**

![Parcial 1: reporte mensual con cursores anidados, VARRAY y excepciones](evidencias-capturas/16-plsql-parcial-1.png)

</details>

## Puesta en marcha

### Archivos `.bat`

| Archivo | Para qué sirve | Cuándo usarlo |
|---|---|---|
| `configurar.bat` | Prepara todo el proyecto: llama a `setup_oracle.bat`, crea el contenedor de MongoDB y el `.env`, instala dependencias y crea el usuario gestor | Una vez, en un PC nuevo |
| `iniciar.bat` | Enciende los contenedores, el backend y el frontend, y abre la app en el navegador | Cada vez que quieras usar la app |
| `setup_oracle.bat` | Prepara solo Oracle: instala Docker si falta, crea el contenedor y el usuario `RAFA`, y ejecuta los scripts SQL | Normalmente no hace falta abrirlo; sirve para preparar solo la base |

### PC nuevo

Clona el repositorio y ejecuta **`configurar.bat`** (clic derecho → ejecutar como administrador si Docker pide permisos).
Hace todo lo de abajo: instala o enciende Docker Desktop, crea los contenedores `oracle-docker` y `terminal-mongo`,
carga el esquema y los datos de ejemplo de Oracle, genera el `.env`, instala dependencias y crea el usuario gestor.

Te pedirá tres claves: la del usuario `RAFA` de Oracle, la de SYS del contenedor (solo si es la primera vez) y la del gestor.
Si Docker se instala en ese momento, reinicia el PC y vuelve a ejecutar `configurar.bat`.
Después, `iniciar.bat` abre la app en http://localhost:5173.

### Qué hace cada paso (referencia)

1. **Requisitos:** Node 22.12 o superior, Docker Desktop.
2. **Oracle** (`setup_oracle.bat`): contenedor `oracle-docker`, usuario `RAFA` y, en orden, los scripts de `database/oracle/`:
   tablas y datos, paquetes, triggers, login y secuencia. El detalle de cada archivo está en `database/oracle/README.md`.
3. **MongoDB:** contenedor `terminal-mongo` en el puerto 27017.
4. **`.env`:** creado desde `.env.example` con `SESSION_SECRET` generado, `AUTH_MODE=oracle` y el usuario RAFA.
   Si ya existe, no se toca.
5. **Usuario del gestor:** `cd backend && npm run usuario -- crear gestor` (la clave se pide por teclado; solo se guarda su hash).

Modo de login: con `AUTH_MODE=dev` entra el usuario `DEV_USER` / `DEV_PASSWORD`, sin trigger. Solo para pruebas.

Al 3.er intento fallido el trigger bloquea la cuenta y lo anota en `BITACORA_LOGIN`.
Para desbloquear: `npm run usuario -- desbloquear gestor`.

## Dónde está cada cosa

| Qué | Archivo |
|---|---|
| Rutas de la API | `backend/src/routes/` |
| Validaciones y reglas | `backend/src/services/` |
| Paquetes y triggers de Oracle | `database/oracle/` |
| Demostración en vivo de PL/SQL | `database/oracle/demo/` |
| Scripts de MongoDB | `database/mongo/` |
| Informes de las entregas | `docs/` |
| Rutas e incidencias en Mongo | `backend/src/mongo/` y `database/mongo/` |
| Claves y direcciones | `.env` (no se sube a Git) |

## Pruebas

- Backend: `cd backend && npm test`
- Frontend: `cd frontend && npm test`

## Limitaciones conocidas

- El destino de una ruta admite hasta 21 caracteres, por el largo de `NOMBRE_RECORRIDO` en Oracle.
- El cierre de sesión se recuerda en memoria: si el backend se reinicia, un token cerrado vuelve a servir hasta que venza (8 h).
- No hay roles: cualquier usuario que ingresa puede editar o borrar todo.
- Mapa opcional: `VITE_GOOGLE_MAPS_KEY` con Maps Embed API, restringida a `http://localhost:5173`. Sin clave, el enlace "Abrir en Google Maps" igual funciona.
