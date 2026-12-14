-- =====================================================================
-- DEMO 6 · Parcial 1: RECORD, VARRAY, cursores anidados y excepciones
-- Bloques anónimos: no crean objetos ni guardan datos.
-- =====================================================================
SET SERVEROUTPUT ON
SET AUTOCOMMIT OFF

-- 1) Conductor sin viajes, para ver la alerta e_sin_viajes en el reporte
INSERT INTO datos_conductor (
  rut, nombres, apellido_paterno, apellido_materno, telefono, email, licencias_conductor_id
) VALUES (
  '21111111-1', 'Pedrini', 'Gonzalini', 'Sotini', '+56911111112', 'pedrini.gonzalini@buses.cl', 13);

-- 2) Reporte mensual: RECORD y cursor maestro-detalle con parámetros
DECLARE
   TYPE t_recorrido_info IS RECORD (
      id_registro       NUMBER,
      fecha_recorrido   DATE,
      rut_conductor     VARCHAR(12),
      nombres_conductor VARCHAR2(100),
      patente_bus       VARCHAR(10),
      nombre_recorrido  VARCHAR2(100)
   );
   v_recorrido t_recorrido_info;
   -- 1er Cursor: Obtiene todos los conductores
   CURSOR c_conductores IS
      SELECT
         rut,
         nombres,
         apellido_paterno
      FROM DATOS_CONDUCTOR;
    -- 2do Cursos (Complejo): realiza JOINs filtrando por RUT y Mes
   CURSOR c_recorridos(
      p_rut_conductor VARCHAR2,
      p_mes_recorrido NUMBER
   ) IS
      SELECT
         rrb.id,
         rrb.fecha_recorrido,
         dc.rut,
         dc.nombres || ' ' || dc.apellido_paterno AS nombres_conductor,
         rrb.bus_patente,
         rec.nombre_recorrido
      FROM REGISTRO_RECORRIDO_BUS rrb
      JOIN DATOS_CONDUCTOR dc ON rrb.datos_conductor_rut = dc.rut
      JOIN RECORRIDOS rec ON rrb.recorridos_id = rec.id
      WHERE dc.rut = p_rut_conductor
         AND EXTRACT(MONTH FROM rrb.fecha_recorrido) = p_mes_recorrido;
   -- Variables y Excepcion personalizada
   v_mes_consulta    NUMBER := 9; -- Mes a consultar (Septiembre)
   v_cont_recorridos NUMBER;
   e_sin_viajes      EXCEPTION;
BEGIN
   DBMS_OUTPUT.PUT_LINE('=================================================='  || chr(10) ||
                        '   REPORTE MENSUAL DE RECORRIDOS POR CONDUCTOR   '   || chr(10) ||
                        '==================================================');
   -- Iterar sobre cada conductor
   FOR r_cond IN c_conductores LOOP
      v_cont_recorridos := 0;
      DBMS_OUTPUT.PUT_LINE('--------------------------------------------------'              || chr(10) ||
                           'Conductor: ' || r_cond.nombres || ' ' || r_cond.apellido_paterno ||
                           ' | RUT: ' || r_cond.rut                                          || chr(10) ||
                           '--------------------------------------------------');
      -- Sub-bloque interno para aislamiento de excepciones
      BEGIN
         OPEN c_recorridos(r_cond.rut, v_mes_consulta);
         LOOP
            FETCH c_recorridos INTO
               v_recorrido.id_registro,
               v_recorrido.fecha_recorrido,
               v_recorrido.rut_conductor,
               v_recorrido.nombres_conductor,
               v_recorrido.patente_bus,
               v_recorrido.nombre_recorrido;
            EXIT WHEN c_recorridos%NOTFOUND;
            v_cont_recorridos := v_cont_recorridos + 1;
            -- Impresion consumiendo los campos del RECORD
            DBMS_OUTPUT.PUT_LINE('  > [ID: ' || v_recorrido.id_registro || ']' ||
                                 ' Fecha: ' || TO_CHAR(v_recorrido.fecha_recorrido, 'DD/MM/YYYY') ||
                                 ' | Bus: ' || v_recorrido.patente_bus ||
                                 ' | Ruta: ' || v_recorrido.nombre_recorrido);
         END LOOP;
         CLOSE c_recorridos;
         -- Validar si el conductor tuvo recorridos
         IF v_cont_recorridos = 0 THEN
            RAISE e_sin_viajes;
         ELSE
            DBMS_OUTPUT.PUT_LINE('Total recorridos en el mes: ' || v_cont_recorridos);
         END IF;
      EXCEPTION
         -- Captura la excepcion de fila sin detener el loop principal
         WHEN e_sin_viajes THEN
            DBMS_OUTPUT.PUT_LINE('[ALERTA]: El conductor no registra recorridos en el mes.');
      END;
   END LOOP;
   DBMS_OUTPUT.PUT_LINE('=================================================='  || chr(10) ||
                        '              FIN DEL REPORTE                     '  || chr(10) ||
                        '==================================================');
EXCEPTION
   WHEN OTHERS THEN
      DBMS_OUTPUT.PUT_LINE('[ERROR GLOBAL]: Ocurrio un error inesperado - ' || SQLERRM);
END;
/

ROLLBACK;

-- 3) VARRAY con las categorías de licencia válidas
DECLARE
  TYPE t_licencias IS VARRAY(5) OF VARCHAR2(2);
  v_licencias_validas t_licencias := t_licencias('A1', 'A2', 'A3', 'A4', 'A5');
  v_total NUMBER;
BEGIN
  FOR i IN 1 .. v_licencias_validas.COUNT LOOP
    SELECT COUNT(*) INTO v_total
      FROM datos_conductor c
      JOIN licencias_conductor l ON l.id = c.licencias_conductor_id
     WHERE l.tipo_licencia = 'Clase ' || v_licencias_validas(i);
    DBMS_OUTPUT.PUT_LINE('Clase ' || v_licencias_validas(i) || ': ' || v_total || ' conductores');
  END LOOP;
END;
/

-- 4) Excepciones predefinidas: cada bloque interno captura la suya y el resto continúa
DECLARE
  v_nombre datos_conductor.nombres%TYPE;
  v_corto  VARCHAR2(3);
  v_numero NUMBER := 0;
BEGIN
  BEGIN
    SELECT nombres INTO v_nombre FROM datos_conductor WHERE rut = '0-0';
  EXCEPTION
    WHEN NO_DATA_FOUND THEN DBMS_OUTPUT.PUT_LINE('NO_DATA_FOUND: ese RUT no existe');
  END;
  BEGIN
    SELECT nombres INTO v_nombre FROM datos_conductor;
  EXCEPTION
    WHEN TOO_MANY_ROWS THEN DBMS_OUTPUT.PUT_LINE('TOO_MANY_ROWS: la consulta devuelve varias filas');
  END;
  BEGIN
    v_corto := RPAD('x', 10, 'x');
  EXCEPTION
    WHEN VALUE_ERROR THEN DBMS_OUTPUT.PUT_LINE('VALUE_ERROR: el texto no cabe en la variable');
  END;
  BEGIN
    v_numero := 10 / v_numero;
  EXCEPTION
    WHEN ZERO_DIVIDE THEN DBMS_OUTPUT.PUT_LINE('ZERO_DIVIDE: division por cero');
  END;
  BEGIN
    INSERT INTO horarios (id, hora_slot) VALUES (1, '00:00');
  EXCEPTION
    WHEN DUP_VAL_ON_INDEX THEN DBMS_OUTPUT.PUT_LINE('DUP_VAL_ON_INDEX: ese ID ya existe');
  END;
END;
/
