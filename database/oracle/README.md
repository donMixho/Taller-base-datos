# Oracle: dónde está cada cosa

## Código fuente

Se ejecutan en este orden. `configurar.bat` ya lo hace en un PC nuevo.

| Archivo | Contiene |
|---|---|
| `00_tablas_y_datos.sql` | Tablas (DDL) y datos de ejemplo (INSERT) |
| `01_pkg_gestion_terminales.sql` | `PKG_GESTION_TERMINALES`: registrar la salida de un bus |
| `02_triggers_recorridos.sql` | `Bitacora_Registro` y los triggers `TRG_FILA_SECUENCIA_HORAS`, `TRG_SENTENCIA_BITACORA`, `TRG_CT_TRASLAPE_BUS` |
| `03_pkg_mantenedores.sql` | `PKG_MANTENEDORES`: crear conductores y recorridos |
| `04_pkg_reportes.sql` | `PKG_REPORTES`: ranking de conductores, flota por empresa y reportes de la app |
| `05_login.sql` | Usuarios, bitácora y `TRG_BLOQUEO_LOGIN` |
| `06_secuencia_registro_recorrido.sql` | Secuencia de IDs de las salidas |

`respaldo_package_body_antes.sql` es una versión anterior del paquete. No se ejecuta.

El código `-20002` cubre dos reglas, igual que en el informe: mantención vencida (el mensaje empieza con `RN-002`) y orden de las horas.

## Dónde está cada concepto

| Concepto | Dónde |
|---|---|
| `RECORD` y `VARRAY` | `t_conductor` y `t_ranking`, en `04` |
| Cursor explícito (`OPEN`, `FETCH`, `CLOSE`) | `fn_ranking_conductores`, en `04` |
| Cursor con parámetro y bucles anidados | `sp_flota_por_empresa` en `04`, reporte mensual en `demo/6` |
| Función sin parámetros | `fn_contar_mantenciones_vencidas` en `01`, `fn_total_recorridos` en `04` |
| Procedimiento sin parámetros | `sp_reporte_mantenciones_vencidas` en `01`, `sp_mostrar_ranking` en `04` |
| `SYS_REFCURSOR` hacia la app | `sp_frecuencia_conductores`, en `04` |
| Excepción definida por el usuario | `e_sin_recorridos` en `04`, `e_licencia_vencida` en `03` |
| Excepciones predefinidas | `demo/6_parcial_1.sql` |
| Función privada del paquete | `fn_licencia_valida` y `fn_hora_slot` en `01`, `fn_id_direccion` en `03` |
| Trigger de fila | `TRG_FILA_SECUENCIA_HORAS`, en `02` |
| Trigger de sentencia | `TRG_SENTENCIA_BITACORA`, en `02` |
| Trigger compuesto | `TRG_CT_TRASLAPE_BUS`, en `02` |

## Demostración en vivo (`demo/`)

| Archivo | Qué muestra |
|---|---|
| `demo/1_compilar.sql` | Compilar, ver el estado `VALID` / `INVALID` y leer un error de compilación |
| `demo/2_pkg_gestion_terminales.sql` | Parcial 2: pruebas T1 a T10 del informe |
| `demo/3_pkg_mantenedores.sql` | Conductor y recorrido nuevos, y los errores -20007, -20008 y -20009 |
| `demo/4_login.sql` | Bloqueo al tercer intento, desbloqueo y bitácora |
| `demo/5_pkg_reportes.sql` | `RECORD`, `VARRAY`, cursores, bucles anidados y el error -20010 |
| `demo/6_parcial_1.sql` | Parcial 1: reporte mensual, `VARRAY` de licencias y excepciones predefinidas |

En SQL Developer, conectado como `RAFA` (servicio `FREEPDB1`):

1. Abre el archivo y elige la conexión arriba a la derecha.
2. Para ver todo de una vez, presiona **F5**. Para ir paso a paso, pon el cursor en un bloque y presiona **Ctrl+Enter**.
3. Si vas paso a paso, abre **Ver > Salida de DBMS** y actívala para ver los mensajes.

Cada demo deja los datos como estaban. Si vas paso a paso, llega hasta el último paso: ahí está el `ROLLBACK`.
Ejecuta la demo 2 completa con **F5**, porque sus pruebas dependen unas de otras.

Para mostrar la compilación de un paquete completo, abre `01_pkg_gestion_terminales.sql` o `03_pkg_mantenedores.sql` y presiona **F5**.
