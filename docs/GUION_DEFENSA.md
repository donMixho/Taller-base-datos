# Guion de Defensa en Vivo — Terminal Puerto Montt (BDY1103)

**Modalidad:** Sin presentación (sin PPT). Demostración directa del flujo en la aplicación web + apertura del código fuente (Oracle PL/SQL, Node.js y MongoDB) explicando qué objeto de base de datos se dispara en cada acción.

**Integrantes (4):** Leandro Ruiz · Martín Papic · Tomás Herrera · Javier Cataldo  
**Duración estimada:** 14–16 minutos (~3.5–4 min por integrante, con Leandro guiando la apertura y el núcleo PL/SQL).

---

## Checklist 10 minutos antes de presentar

1. **Docker Desktop** encendido con ambos contenedores arriba (`oracle-docker` y `terminal-mongo`).
2. Ejecutar `iniciar.bat` y verificar `http://localhost:5173` abierto en pantalla.
3. Tener **VS Code** con estas pestañas ya abiertas en orden:
   - [`database/oracle/05_login.sql`](../database/oracle/05_login.sql)
   - [`database/oracle/03_pkg_mantenedores.sql`](../database/oracle/03_pkg_mantenedores.sql) y [`backend/src/routes/rutas.js`](../backend/src/routes/rutas.js)
   - [`database/oracle/01_pkg_gestion_terminales.sql`](../database/oracle/01_pkg_gestion_terminales.sql) y [`database/oracle/02_triggers_recorridos.sql`](../database/oracle/02_triggers_recorridos.sql)
   - [`database/oracle/04_pkg_reportes.sql`](../database/oracle/04_pkg_reportes.sql)
   - [`backend/src/mongo/incidencias.repo.js`](../backend/src/mongo/incidencias.repo.js) y [`database/mongo/terminal_mongodb_crud.js`](../database/mongo/terminal_mongodb_crud.js)
4. Tener **SQL Developer** conectado como `RAFA@localhost:1521/FREEPDB1` con `Ver > Salida de DBMS` activada y los scripts de [`database/oracle/demo/`](../database/oracle/demo/) listos por si el profesor pide ejecución en vivo.
5. Tener una terminal abierta en `backend/` para desbloquear rápido tras la demo de login:
   ```powershell
   npm run usuario -- desbloquear gestor
   ```

---

## Reparto de bloques (equitativo, con Leandro como eje técnico)

```mermaid
flowchart LR
  B1["1. Leandro (4 min)<br/>Arquitectura + Salidas<br/>PKG_GESTION_TERMINALES + 3 Triggers"] --> B2["2. Martín (3.5 min)<br/>Login (TRG_BLOQUEO_LOGIN)<br/>Conductores y Rutas (Oracle+Mongo)"]
  B2 --> B3["3. Tomás (3.5 min)<br/>Reportes (SYS_REFCURSOR)<br/>RECORD, VARRAY, Cursores y Loops"]
  B3 --> B4["4. Javier (3.5 min)<br/>Incidencias en MongoDB<br/>CRUD, Validaciones y Cierre"]
```

> **Orden natural en la app:** si parten en la pantalla de **Login**, **Leandro** hace la introducción de 30 segundos (arquitectura Oracle + MongoDB) → entra **Martín** con el Login/bloqueo y Conductores/Rutas → retoma **Leandro** con el bloque fuerte (Salidas + `PKG_GESTION_TERMINALES` + los 3 triggers) → **Tomás** (Reportes + PL/SQL avanzado) → **Javier** (Incidencias + MongoDB + cierre). Así no cambian de pantalla innecesariamente.

---

### Bloque A · Introducción y Núcleo Operacional — **Leandro Ruiz** (~4–4.5 min)

**1) Apertura (30 s, desde la pantalla de Inicio o Login):**
- Presentar el caso: gestión de flujo de buses del **Terminal Puerto Montt** con arquitectura híbrida:
  - **Oracle** guarda el núcleo transaccional e integridad fuerte (buses, conductores, licencias, recorridos, salidas, usuarios).
  - **MongoDB** guarda datos de esquema variable o que siempre se leen embebidos (incidencias con seguimientos y paradas de rutas).
- Dar el pase a Martín para el Login y Mantenedores, y luego retomar en **Salidas**.

**2) Demo en vivo en la app — Salidas de buses:**
- Ir a **Inicio** (mostrar línea de la jornada e indicadores) y luego a **Salidas**.
- Registrar una **salida válida** → explicar que el ID viene de la secuencia `seq_registro_recorrido_bus`.
- Intentar registrar **otra salida del mismo bus en el mismo rango horario** → la app muestra el rechazo por traslape (`HTTP 409`, `ORA-20003`).

**3) Código a mostrar y explicar:**
- Abrir [`database/oracle/01_pkg_gestion_terminales.sql`](../database/oracle/01_pkg_gestion_terminales.sql#L7-L165):
  - **Spec vs Body:** constantes/funciones **privadas** (`c_dias_aviso`, `fn_licencia_valida`, `fn_hora_slot`) vs **públicas** (`fn_validar_mantencion_bus`, `fn_contar_mantenciones_vencidas`, `sp_registrar_salida_bus`, `sp_reporte_mantenciones_vencidas`).
  - Destacar que hay funciones y procedimientos **con y sin parámetros**, y que `sp_registrar_salida_bus` **no hace `COMMIT`** (el control transaccional queda en quien llama) y maneja `DUP_VAL_ON_INDEX` (`-20006`).
- Abrir [`database/oracle/02_triggers_recorridos.sql`](../database/oracle/02_triggers_recorridos.sql#L30-L123):
  - **Trigger de fila** (`TRG_FILA_SECUENCIA_HORAS`): valida horario del terminal 05:00–23:55 (`-20004`) y que entrada < salida (`-20002`). Consulta `Horarios` (otra tabla), por eso no produce tabla mutante.
  - **Trigger de sentencia** (`TRG_SENTENCIA_BITACORA`): sin `FOR EACH ROW`; se dispara una sola vez por sentencia (`INSERT`/`UPDATE`/`DELETE`) para auditar en `Bitacora_Registro`.
  - **Trigger compuesto** (`TRG_CT_TRASLAPE_BUS` — `COMPOUND TRIGGER`): guarda los datos de las filas afectadas en una colección en memoria en `AFTER EACH ROW` y consulta `Registro_Recorrido_Bus` en `AFTER STATEMENT` para detectar traslapes (`-20003`) **sin caer en `ORA-04091` (tabla mutante)**.
- *(Opcional si el profesor pide verlo en SQL Developer)*: ejecutar [`database/oracle/demo/2_pkg_gestion_terminales.sql`](../database/oracle/demo/2_pkg_gestion_terminales.sql) con **F5** (pruebas T1–T10 con `ROLLBACK` automático).

---

### Bloque B · Login, Seguridad y Mantenedores — **Martín Papic** (~3.5 min)

**1) Demo en vivo en la app — Login y bloqueo:**
- En `/login`, ingresar clave incorrecta **3 veces** con `gestor` → en el 3.er intento la app responde **`423 Cuenta bloqueada por 3 intentos fallidos`**.
- Desbloquear desde la terminal (`npm run usuario -- desbloquear gestor`) e ingresar con la clave correcta.

**2) Código a mostrar y explicar (Login):**
- Abrir [`database/oracle/05_login.sql`](../database/oracle/05_login.sql#L40-L65):
  - Explicar `TRG_BLOQUEO_LOGIN` (`BEFORE UPDATE OF intentos_fallidos, ultimo_acceso ON usuario_sistema FOR EACH ROW`).
  - Punto clave: **el backend solo suma intentos**; es **Oracle** quien decide bloquear (`:NEW.bloqueado := 1`, `:NEW.fecha_bloqueo := SYSTIMESTAMP`) al llegar a `c_max_intentos = 3`, y registra cada evento (`FALLO`, `BLOQUEO`, `INGRESO`, `DESBLOQUEO`) en `bitacora_login`.
  - Mencionar que las contraseñas nunca se guardan en texto plano (hash `scrypt` con sal).

**3) Demo en vivo + código — Conductores y Rutas:**
- En **Conductores**: mostrar un error de validación o registrar un conductor nuevo.
- En **Rutas**: crear una ruta con paradas intermedias.
- Abrir [`database/oracle/03_pkg_mantenedores.sql`](../database/oracle/03_pkg_mantenedores.sql#L26-L91):
  - `sp_registrar_conductor`: **excepción definida por el usuario** `e_licencia_vencida` (`-20007`) y validación de RUT duplicado (`-20008`).
  - `sp_crear_recorrido`: **función privada** `fn_id_direccion` (crea la dirección si no existe) y validación de destino duplicado (`-20009`).
- Abrir [`backend/src/routes/rutas.js`](../backend/src/routes/rutas.js#L12-L48):
  - Explicar la **coordinación Oracle + MongoDB**: primero llama a `pkg_mantenedores.sp_crear_recorrido` (sin commit), luego guarda las paradas en MongoDB y recién ahí hace `conexion.commit()`. Si Mongo falla, Oracle hace `ROLLBACK` y no quedan datos huérfanos. Al borrar una ruta, si el destino ya tiene salidas, Oracle lanza `ORA-02292` (integridad referencial) y se cancela el borrado en ambos motores.

---

### Bloque C · Reportes y PL/SQL Avanzado — **Tomás Herrera** (~3.5 min)

**1) Demo en vivo en la app — Reportes:**
- Entrar a la pestaña **Reportes** en la app y mostrar las dos tablas cargadas desde Oracle: **Mantenciones vencidas** y **Frecuencia / viajes por conductor**.

**2) Código a mostrar y explicar:**
- Abrir [`backend/src/routes/reportes.js`](../backend/src/routes/reportes.js#L6-L10) (10 s): mostrar que el backend no hace queries sueltas para estos reportes, sino que invoca `pkg_reportes.sp_mantenciones_vencidas(:datos)` y `pkg_reportes.sp_frecuencia_conductores(:datos)` recibiendo un `SYS_REFCURSOR`.
- Abrir [`database/oracle/04_pkg_reportes.sql`](../database/oracle/04_pkg_reportes.sql#L8-L138):
  - **`RECORD` y `VARRAY`** (líneas 10–17): `t_conductor` (estructura de fila) y `t_ranking IS VARRAY(5) OF t_conductor` (top 5 acotado).
  - **Cursor explícito manual** (`fn_ranking_conductores`, líneas 46–65): `OPEN` → `LOOP` → `FETCH ... INTO v_fila` → `EXIT WHEN c_conductores%NOTFOUND OR v_ranking.COUNT = v_ranking.LIMIT` → `EXTEND` → `CLOSE`.
  - **Excepción propia con `PRAGMA EXCEPTION_INIT`** (`e_sin_recorridos`, `-20010`, líneas 19–20 y 67–83) en `sp_mostrar_ranking` (procedimiento sin parámetros que reutiliza `fn_total_recorridos` y `fn_ranking_conductores`).
  - **Cursor con parámetro y bucles anidados** (`sp_flota_por_empresa`, líneas 86–110): cursor externo `c_empresas` y cursor interno parametrizado `c_buses(p_empresa_id)` para listar la flota y sus viajes por empresa.
- **Ejecución rápida en SQL Developer:** correr [`database/oracle/demo/5_pkg_reportes.sql`](../database/oracle/demo/5_pkg_reportes.sql) con **F5** (muestra en `DBMS_OUTPUT` el ranking, la flota por empresa y el disparo controlado del error `-20010`). Si pide ver la Parcial 1, también está listo [`database/oracle/demo/6_parcial_1.sql`](../database/oracle/demo/6_parcial_1.sql).

---

### Bloque D · NoSQL (MongoDB), Comparativa y Cierre — **Javier Cataldo** (~3.5 min)

**1) Demo en vivo en la app — Incidencias:**
- Ir a **Incidencias**, crear una incidencia nueva (mostrar cómo cambian los campos del formulario al cambiar el `tipo`: `atraso` pide `minutos`, `falla_mecanica` pide `componente`, `accidente` pide `lugar` y `lesionados`).
- Agregar un **seguimiento** a esa incidencia y mostrar que aparece inmediatamente dentro del mismo registro.

**2) Código a mostrar y explicar:**
- Abrir [`backend/src/mongo/incidencias.repo.js`](../backend/src/mongo/incidencias.repo.js#L10-L44) y [`database/mongo/crear_coleccion.js`](../database/mongo/crear_coleccion.js#L1-L18):
  - **Por qué en MongoDB y no en Oracle:**
    1. `detalle` es **polimórfico** (cambia según `tipo`): en relacional obligaría a muchas columnas nulas o múltiples tablas hijas.
    2. `seguimientos` es un **arreglo embebido**: siempre se lee junto a la incidencia (sin `JOIN`) y se agrega de forma atómica con `$push` (`agregarSeguimiento`, líneas 33–39).
  - **Trade-off / límite conocido:** `patente` referencia al bus de Oracle, pero MongoDB no valida claves foráneas contra Oracle; la integridad se cuida con `$jsonSchema` en Mongo + validaciones en la app.
- **Demo en consola (opcional / si el profesor pide ver CRUD y validaciones de la Parcial 3):**
  ```powershell
  docker cp database/mongo/terminal_mongodb_crud.js terminal-mongo:/tmp/
  docker exec terminal-mongo mongosh --quiet --file /tmp/terminal_mongodb_crud.js
  ```
  Explicar que ejecuta 20 pruebas CRUD sobre `bitacora`, `observaciones_mantenimiento` y `eventos_bus`, incluyendo rechazos esperados por `$jsonSchema` (código `121`) e índice único (código `11000`).

**3) Cierre (20 s):**
- Resumir el valor de combinar ambos motores: reglas críticas e integridad en Oracle (PL/SQL + triggers) y flexibilidad/historial embebido en MongoDB, todo integrado en una sola aplicación operativa.

---

## Banco de preguntas probables del profesor (respuestas cortas)

| Pregunta | Quién responde | Respuesta clave |
|---|---|---|
| **¿Por qué usaron `COMPOUND TRIGGER` en traslape y no un trigger de fila normal?** | Leandro | Porque un trigger `FOR EACH ROW` no puede hacer `SELECT` sobre la misma tabla que está modificando (`Registro_Recorrido_Bus`), lanzaría **`ORA-04091` (tabla mutante)**. El `COMPOUND TRIGGER` guarda las filas en memoria en `AFTER EACH ROW` y consulta la tabla recién en `AFTER STATEMENT`. |
| **¿Por qué `TRG_FILA_SECUENCIA_HORAS` sí puede hacer `SELECT` siendo de fila?** | Leandro | Porque consulta la tabla **`Horarios`**, no `Registro_Recorrido_Bus`, así que no hay tabla mutante. |
| **¿Qué diferencia hay entre `TRG_SENTENCIA_BITACORA` y uno de fila?** | Leandro | No lleva `FOR EACH ROW`: si un `UPDATE` modifica 50 filas, el de sentencia se ejecuta **1 sola vez**, ideal para bitácora de operaciones. |
| **¿Por qué el trigger de login es `BEFORE UPDATE` y no `AFTER UPDATE`?** | Martín | Porque necesita modificar `:NEW.bloqueado` y `:NEW.fecha_bloqueo` antes de que Oracle escriba la fila; en un `AFTER` ya no se pueden alterar los valores `:NEW`. |
| **¿Por qué `sp_crear_recorrido` no hace `COMMIT` dentro del package?** | Martín | Porque el backend debe insertar también las paradas en MongoDB; si el `COMMIT` ocurriera en Oracle antes, un fallo en Mongo dejaría un recorrido creado a medias sin poder hacer `ROLLBACK`. |
| **¿Por qué usaron `VARRAY(5)` y no una Nested Table?** | Tomás | Porque el ranking tiene un **límite superior fijo y conocido** (Top 5 conductores) y se recorre siempre denso de `1` a `COUNT`. |
| **¿Qué pasa si `fn_ranking_conductores` o `sp_mostrar_ranking` corren sin recorridos?** | Tomás | `sp_mostrar_ranking` valida `v_total = 0`, dispara `RAISE e_sin_recorridos` (enlazada con `PRAGMA EXCEPTION_INIT` a `-20010`) y la captura en `EXCEPTION`. |
| **¿Por qué no pusieron las incidencias en Oracle también?** | Javier | Porque el subdocumento `detalle` cambia de campos según el tipo de incidencia y el historial de `seguimientos` se consulta siempre junto al documento padre; en MongoDB se resuelve con documentos embebidos y `$push` sin `JOIN` ni columnas nulas. |
