# Guion de Defensa en Vivo — Terminal Puerto Montt (BDY1103)

**Modalidad:** Sin PPT. Alternar uso de la aplicación en vivo ↔ revisión del código fuente (qué objeto de BD se dispara, qué lo gatilla, por qué se implementó así y cómo se refleja en pantalla).  
**Límite estricto:** **10:00 minutos cronometrados** (todo lo que quede fuera no se evalúa).  
**Meta del guion:** **9:00 minutos exactos** (1:00 de margen para transiciones).  
**Integrantes (4):** Leandro Ruiz · Martín Papic · Tomás Herrera · Javier Cataldo *(evaluación individual)*.

---

## Preparación 5 minutos antes (para no perder ni 1 segundo)

1. `iniciar.bat` corriendo, navegador abierto en **`http://localhost:5173/login`** (en pantalla completa / mitad de pantalla).
2. **VS Code** abierto al lado (o con `Alt+Tab` limpio) con **exactamente estas 7 pestañas** ya posicionadas en las líneas indicadas:
   1. [`database/oracle/05_login.sql`](../database/oracle/05_login.sql#L40-L65) (`TRG_BLOQUEO_LOGIN`)
   2. [`database/oracle/03_pkg_mantenedores.sql`](../database/oracle/03_pkg_mantenedores.sql#L26-L91) (`PKG_MANTENEDORES`)
   3. [`backend/src/routes/rutas.js`](../backend/src/routes/rutas.js#L12-L48) (transacción Oracle + MongoDB)
   4. [`database/oracle/01_pkg_gestion_terminales.sql`](../database/oracle/01_pkg_gestion_terminales.sql#L7-L165) (`PKG_GESTION_TERMINALES`)
   5. [`database/oracle/02_triggers_recorridos.sql`](../database/oracle/02_triggers_recorridos.sql#L30-L123) (triggers fila, sentencia y compuesto)
   6. [`database/oracle/04_pkg_reportes.sql`](../database/oracle/04_pkg_reportes.sql#L8-L138) (`PKG_REPORTES`)
   7. [`backend/src/mongo/incidencias.repo.js`](../backend/src/mongo/incidencias.repo.js#L10-L44) (CRUD MongoDB)
3. Una terminal en `backend/` con el comando ya escrito (sin presionar Enter aún) para desbloquear en 2 segundos:
   ```powershell
   npm run usuario -- desbloquear gestor
   ```
4. **No abrir SQL Developer ni consola de Mongo durante los 10 minutos** (dejarlos solo como respaldo si el profesor pregunta al final).

---

## Cronograma (9:00 total)

```mermaid
flowchart LR
  T0["0:00–0:20<br/>Leandro<br/>Apertura (0:20)"] --> T1["0:20–2:20<br/>Martín<br/>Login + Rutas (2:00)"]
  T1 --> T2["2:20–4:50<br/>Leandro<br/>Salidas + Triggers (2:30)"]
  T2 --> T3["4:50–6:50<br/>Tomás<br/>Reportes PL/SQL (2:00)"]
  T3 --> T4["6:50–9:00<br/>Javier<br/>CRUD Mongo + Cierre (2:10)"]
```

| Tiempo | Integrante | Tiempo asignado | Foco |
|---|---|---:|---|
| `0:00 – 0:20` | **Leandro Ruiz** | 0:20 | Contexto y arquitectura híbrida (Oracle + MongoDB) |
| `0:20 – 2:20` | **Martín Papic** | 2:00 | Login + `TRG_BLOQUEO_LOGIN` + `PKG_MANTENEDORES` + transacción Oracle/Mongo |
| `2:20 – 4:50` | **Leandro Ruiz** | 2:30 | Salidas (válida + traslape) + `PKG_GESTION_TERMINALES` + 3 triggers |
| `4:50 – 6:50` | **Tomás Herrera** | 2:00 | Reportes (`SYS_REFCURSOR`) + `RECORD`, `VARRAY`, cursores y bucles anidados |
| `6:50 – 9:00` | **Javier Cataldo** | 2:10 | **CRUD completo MongoDB** (Crear, Consultar, Actualizar, Eliminar) + cierre |
| `9:00 – 10:00` | *Colchón* | 1:00 | Margen de seguridad / transiciones |

---

### `0:00 – 0:20` · Apertura — **Leandro Ruiz** (20 s)

- Presentar la app: gestión de flujo de buses del **Terminal Puerto Montt** (React + Node/Express + **Oracle** + **MongoDB**).
- Regla de arquitectura en una frase: **Oracle** resguarda la operación transaccional e integridad fuerte (usuarios, conductores, buses, recorridos, salidas); **MongoDB** guarda documentos de estructura variable o embebida (incidencias con seguimientos y paradas de rutas).
- Pase inmediato a **Martín** en la pantalla de Login.

---

### `0:20 – 2:20` · Login y Mantenedores — **Martín Papic** (2:00)

**En la app (0:40):**
1. Ingresar clave incorrecta **3 veces** con `gestor` → en el 3.er intento aparece **`Cuenta bloqueada por 3 intentos fallidos`** (`HTTP 423`).
2. Presionar Enter en la terminal (`npm run usuario -- desbloquear gestor`) e iniciar sesión correctamente.
3. Ir a **Rutas** y crear una ruta rápida (ej. destino `Ancud` con 1 parada).

**En VS Code (1:20):**
1. [`database/oracle/05_login.sql`](../database/oracle/05_login.sql#L40-L65):
   - Mostrar `TRG_BLOQUEO_LOGIN` (`BEFORE UPDATE OF intentos_fallidos, ultimo_acceso ON usuario_sistema FOR EACH ROW`).
   - Explicar: el backend solo suma `intentos_fallidos`; **Oracle decide el bloqueo** (`:NEW.bloqueado := 1`) al 3.er fallo y registra `FALLO`, `BLOQUEO`, `INGRESO` y `DESBLOQUEO` en `bitacora_login`. Es `BEFORE` porque modifica `:NEW` antes de escribir.
2. [`database/oracle/03_pkg_mantenedores.sql`](../database/oracle/03_pkg_mantenedores.sql#L26-L91) + [`backend/src/routes/rutas.js`](../backend/src/routes/rutas.js#L12-L39):
   - En `PKG_MANTENEDORES`: `sp_crear_recorrido` usa la **función privada** `fn_id_direccion` y valida destino repetido (`-20009`); `sp_registrar_conductor` usa la **excepción de usuario** `e_licencia_vencida` (`-20007`) y valida RUT duplicado (`-20008`).
   - En `rutas.js`: el package **no hace `COMMIT`**; el backend inserta en Oracle, guarda las paradas en MongoDB y recién ahí hace `commit()`. Si Mongo falla, Oracle hace `ROLLBACK`.

---

### `2:20 – 4:50` · Salidas, Package y los 3 Triggers — **Leandro Ruiz** (2:30)

**En la app (0:50):**
1. Ir a **Salidas** y registrar una **salida válida** → mostrar que aparece en la tabla (ID asignado por `seq_registro_recorrido_bus`).
2. Intentar registrar **otra salida del mismo bus en el mismo horario** → la app muestra el rechazo por traslape (`HTTP 409`, `ORA-20003`).

**En VS Code (1:40):**
1. [`database/oracle/01_pkg_gestion_terminales.sql`](../database/oracle/01_pkg_gestion_terminales.sql#L7-L165):
   - Mostrar la encapsulación **Spec vs Body**: privados (`c_dias_aviso`, `fn_licencia_valida`, `fn_hora_slot`) vs públicos con y sin parámetros (`fn_validar_mantencion_bus`, `fn_contar_mantenciones_vencidas`, `sp_registrar_salida_bus`, `sp_reporte_mantenciones_vencidas`).
   - En `sp_registrar_salida_bus`: valida licencia (`-20001`), mantención (`-20002`), captura `DUP_VAL_ON_INDEX` (`-20006`) y delega el `COMMIT` al llamador.
2. [`database/oracle/02_triggers_recorridos.sql`](../database/oracle/02_triggers_recorridos.sql#L30-L123):
   - **Trigger de fila** (`TRG_FILA_SECUENCIA_HORAS`): valida horario del terminal 05:00–23:55 (`-20004`) y entrada < salida (`-20002`); consulta `Horarios` (otra tabla), sin tabla mutante.
   - **Trigger de sentencia** (`TRG_SENTENCIA_BITACORA`): sin `FOR EACH ROW`, audita una vez por sentencia en `Bitacora_Registro`.
   - **Trigger compuesto** (`TRG_CT_TRASLAPE_BUS` — `COMPOUND TRIGGER`): fue el que acaba de rechazar el traslape (`-20003`). Guarda las filas en memoria en `AFTER EACH ROW` y consulta `Registro_Recorrido_Bus` en `AFTER STATEMENT` para evitar **`ORA-04091` (tabla mutante)**.

---

### `4:50 – 6:50` · Reportes y PL/SQL Avanzado — **Tomás Herrera** (2:00)

**En la app (0:30):**
1. Ir a **Reportes** y mostrar ambas tablas en pantalla: **Mantenciones vencidas** y **Viajes / frecuencia por conductor**.

**En VS Code (1:30):**
1. [`backend/src/routes/reportes.js`](../backend/src/routes/reportes.js#L6-L10) (15 s): ambos endpoints llaman a `pkg_reportes` recibiendo un **`SYS_REFCURSOR`**.
2. [`database/oracle/04_pkg_reportes.sql`](../database/oracle/04_pkg_reportes.sql#L8-L138) (1:15):
   - **`RECORD` y `VARRAY`** (líneas 10–17): `t_conductor` y `t_ranking IS VARRAY(5) OF t_conductor` (top 5 acotado).
   - **Cursor explícito** (`fn_ranking_conductores`, líneas 46–65): ciclo manual `OPEN` → `FETCH INTO v_fila` → `EXIT WHEN %NOTFOUND OR COUNT = LIMIT` → `EXTEND` → `CLOSE`.
   - **Excepción propia con `PRAGMA EXCEPTION_INIT`** (`e_sin_recorridos`, `-20010`, líneas 19–20 y 67–83) en `sp_mostrar_ranking` (sin parámetros).
   - **Cursor con parámetro y bucles anidados** (`sp_flota_por_empresa`, líneas 86–110): cursor externo `c_empresas` + cursor interno `c_buses(p_empresa_id)`.
   - **`SYS_REFCURSOR`** (líneas 113–136): `sp_frecuencia_conductores` y `sp_mantenciones_vencidas` que alimentan la vista recién mostrada.

---

### `6:50 – 9:00` · CRUD Completo en MongoDB y Cierre — **Javier Cataldo** (2:10)

**En la app — las 4 operaciones CRUD en vivo (1:00):**
1. Ir a **Incidencias**.
2. **CREATE (Crear):** crear una incidencia (mostrar cómo al cambiar el `tipo` cambian los campos del formulario: `atraso` pide `minutos`, `accidente` pide `lugar` y `lesionados`).
3. **READ (Consultar):** mostrarla listada y aplicar el filtro por estado o patente.
4. **UPDATE (Actualizar):** agregar un **seguimiento** y cambiar su estado a **cerrada** (o editar descripción).
5. **DELETE (Eliminar):** eliminar la incidencia de prueba y verificar que desaparece de la lista.

**En VS Code (0:55):**
1. [`backend/src/mongo/incidencias.repo.js`](../backend/src/mongo/incidencias.repo.js#L10-L44):
   - Señalar las 4 operaciones recién ejecutadas: `crear` (`insertOne`), `listar`/`buscar` (`find`), `actualizar` (`findOneAndUpdate` con `$set`) + `agregarSeguimiento` (`$push` al arreglo embebido sin reescribir el documento), y `eliminar` (`deleteOne`).
   - Explicar **por qué MongoDB y no Oracle**: `detalle` es polimórfico (cambia según el tipo, evitando columnas nulas) y `seguimientos` va embebido (se lee sin `JOIN`). Mencionar [`crear_coleccion.js`](../database/mongo/crear_coleccion.js) (`$jsonSchema` + índice por patente y fecha) y el límite conocido (sin FK hacia Oracle).

**Cierre (0:15):**
- Resumen final: cada motor cumple su fortaleza — Oracle garantiza reglas de negocio e integridad con packages y triggers; MongoDB aporta flexibilidad y documentos embebidos — integrados en una sola aplicación operativa.

---

## Respaldo (solo si el profesor pregunta después de los 10 min)

- **Demos PL/SQL en SQL Developer (`RAFA@localhost:1521/FREEPDB1`, F5 con `ROLLBACK` automático):**
  - [`database/oracle/demo/2_pkg_gestion_terminales.sql`](../database/oracle/demo/2_pkg_gestion_terminales.sql) (pruebas T1–T10)
  - [`database/oracle/demo/5_pkg_reportes.sql`](../database/oracle/demo/5_pkg_reportes.sql) (`RECORD`, `VARRAY`, cursores, `-20010`)
  - [`database/oracle/demo/6_parcial_1.sql`](../database/oracle/demo/6_parcial_1.sql) (reporte mensual Parcial 1)
- **Pruebas CRUD + validaciones `$jsonSchema` (códigos 121 y 11000) de MongoDB:**
  ```powershell
  docker cp database/mongo/terminal_mongodb_crud.js terminal-mongo:/tmp/
  docker exec terminal-mongo mongosh --quiet --file /tmp/terminal_mongodb_crud.js
  ```

---

## Banco de preguntas rápidas (evaluación individual)

| Pregunta del profesor | Respuesta corta y precisa |
|---|---|
| **¿Por qué `COMPOUND TRIGGER` en traslape y no un trigger de fila normal?** | Un trigger `FOR EACH ROW` no puede hacer `SELECT` sobre la misma tabla que modifica (`Registro_Recorrido_Bus`), lanza **`ORA-04091` (tabla mutante)**. El `COMPOUND TRIGGER` guarda filas en `AFTER EACH ROW` y consulta recién en `AFTER STATEMENT`. |
| **¿Por qué `TRG_FILA_SECUENCIA_HORAS` sí hace `SELECT` siendo de fila?** | Porque consulta `Horarios` (otra tabla), no `Registro_Recorrido_Bus`. |
| **¿Diferencia entre trigger de sentencia y de fila?** | El de sentencia (`TRG_SENTENCIA_BITACORA`) no lleva `FOR EACH ROW`: se ejecuta **1 sola vez por sentencia**, afecte 1 o 1000 filas. |
| **¿Por qué `TRG_BLOQUEO_LOGIN` es `BEFORE UPDATE`?** | Porque necesita modificar `:NEW.bloqueado` y `:NEW.fecha_bloqueo` antes de que Oracle escriba la fila. |
| **¿Por qué los packages no hacen `COMMIT` interno?** | Para que el llamador controle la transacción completa; por ejemplo, al crear una ruta, si MongoDB falla al guardar las paradas, Oracle hace `ROLLBACK`. |
| **¿Por qué `VARRAY(5)` y no Nested Table?** | El ranking tiene un límite superior fijo y conocido (Top 5) y siempre es denso (`1..COUNT`). |
| **¿Cómo llega el cursor de Oracle al frontend React?** | `PKG_REPORTES` abre un `OUT SYS_REFCURSOR`, `backend/src/db/oracle.js` (`consultarCursor`) lo recorre y devuelve JSON, y `Reportes.jsx` renderiza la tabla. |
| **¿Por qué incidencias va en MongoDB y no en Oracle?** | `detalle` cambia de esquema según `tipo` (polimorfismo sin columnas nulas) y `seguimientos` se embebe y actualiza con `$push` sin `JOIN`. |
