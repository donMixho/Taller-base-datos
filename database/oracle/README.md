# Oracle: dónde está cada cosa

## Código fuente

Se ejecutan en este orden. `configurar.bat` ya lo hace en un PC nuevo.

| Archivo | Contiene |
|---|---|
| `00_tablas_y_datos.sql` | Tablas y datos de ejemplo |
| `01_pkg_gestion_terminales.sql` | `PKG_GESTION_TERMINALES`: registrar la salida de un bus |
| `02_triggers_recorridos.sql` | `TRG_VALIDA_HORARIO_RECORRIDO`, `TRG_VALIDA_TRASLAPE_RECORRIDO`, `TRG_AUDITORIA_RECORRIDO_SENT` |
| `03_pkg_mantenedores.sql` | `PKG_MANTENEDORES`: crear conductores y recorridos |
| `05_login.sql` | Usuarios, bitácora y `TRG_BLOQUEO_LOGIN` |
| `06_secuencia_registro_recorrido.sql` | Secuencia de IDs de las salidas |

`respaldo_package_body_antes.sql` es una versión anterior del paquete. No se ejecuta.

## Demostración en vivo (`demo/`)

| Archivo | Qué muestra |
|---|---|
| `demo/1_compilar.sql` | Compilar, ver el estado `VALID` / `INVALID` y leer un error de compilación |
| `demo/2_pkg_gestion_terminales.sql` | Una salida correcta y los errores -20001, -20002, -20003 y -20004 |
| `demo/3_pkg_mantenedores.sql` | Conductor y recorrido nuevos, y los errores -20007, -20008 y -20009 |
| `demo/4_login.sql` | Bloqueo al tercer intento, desbloqueo y bitácora |

En SQL Developer, conectado como `RAFA` (servicio `FREEPDB1`):

1. Abre el archivo y elige la conexión arriba a la derecha.
2. Para ver todo de una vez, presiona **F5**. Para ir paso a paso, pon el cursor en un bloque y presiona **Ctrl+Enter**.
3. Si vas paso a paso, abre **Ver > Salida de DBMS** y actívala para ver los mensajes.

Cada demo deja los datos como estaban. Si vas paso a paso, llega hasta el último paso: ahí está la limpieza.
Solo quedan los registros de `BITACORA_SENTENCIA` y algunos números de la secuencia consumidos.

Para mostrar la compilación de un paquete completo, abre `01_pkg_gestion_terminales.sql` o `03_pkg_mantenedores.sql` y presiona **F5**.
