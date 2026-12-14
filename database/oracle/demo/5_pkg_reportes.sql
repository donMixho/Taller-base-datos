-- =====================================================================
-- DEMO 5 · PKG_REPORTES: RECORD, VARRAY, cursores y bucles anidados
-- El paso 5 borra datos y los recupera con ROLLBACK dentro del mismo bloque.
-- =====================================================================
SET SERVEROUTPUT ON

-- 1) Función sin parámetros
SELECT pkg_reportes.fn_total_recorridos AS total_recorridos FROM dual;

-- 2) Procedimiento sin parámetros: un cursor explícito llena un VARRAY de RECORD
BEGIN
  pkg_reportes.sp_mostrar_ranking;
END;
/

-- 3) Bucles anidados: empresas y, dentro de cada una, sus buses
BEGIN
  pkg_reportes.sp_flota_por_empresa;
END;
/

-- 4) SYS_REFCURSOR: lo mismo que recibe la página Reportes de la app
DECLARE
  v_datos  SYS_REFCURSOR;
  v_rut    datos_conductor.rut%TYPE;
  v_nombre VARCHAR2(101 CHAR);
  v_viajes NUMBER;
  v_ultimo VARCHAR2(10);
BEGIN
  pkg_reportes.sp_frecuencia_conductores(v_datos);
  LOOP
    FETCH v_datos INTO v_rut, v_nombre, v_viajes, v_ultimo;
    EXIT WHEN v_datos%NOTFOUND;
    DBMS_OUTPUT.PUT_LINE(RPAD(v_nombre, 22) || v_viajes || ' viajes, ultimo ' || NVL(v_ultimo, '-'));
  END LOOP;
  CLOSE v_datos;
END;
/

-- 5) ORA-20010: excepción propia cuando no hay recorridos, capturada por su nombre
BEGIN
  DELETE FROM registro_recorrido_bus;
  pkg_reportes.sp_mostrar_ranking;
  ROLLBACK;
EXCEPTION
  WHEN pkg_reportes.e_sin_recorridos THEN
    ROLLBACK;
    DBMS_OUTPUT.PUT_LINE('Capturada: ' || SQLERRM);
  WHEN OTHERS THEN
    ROLLBACK;
    RAISE;
END;
/

SELECT pkg_reportes.fn_total_recorridos AS total_recorridos FROM dual;
