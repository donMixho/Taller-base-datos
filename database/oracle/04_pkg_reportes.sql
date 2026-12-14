-- =====================================================================
-- 04 · PKG_REPORTES: consultas del terminal
-- Reúne RECORD, VARRAY, cursores explícitos, bucles anidados,
-- subprogramas sin parámetros, SYS_REFCURSOR y una excepción propia (-20010).
-- Solo lee: no modifica datos.
-- =====================================================================

CREATE OR REPLACE PACKAGE pkg_reportes IS
  -- RECORD: una fila del ranking de conductores
  TYPE t_conductor IS RECORD (
    rut     datos_conductor.rut%TYPE,
    nombre  VARCHAR2(101 CHAR),
    viajes  PLS_INTEGER
  );

  -- VARRAY: el ranking tiene como máximo 5 lugares
  TYPE t_ranking IS VARRAY(5) OF t_conductor;

  e_sin_recorridos EXCEPTION;
  PRAGMA EXCEPTION_INIT(e_sin_recorridos, -20010);

  -- Sin parámetros
  FUNCTION fn_total_recorridos RETURN NUMBER;
  FUNCTION fn_ranking_conductores RETURN t_ranking;
  PROCEDURE sp_mostrar_ranking;
  PROCEDURE sp_flota_por_empresa;

  -- Los usa la app (página Reportes)
  PROCEDURE sp_frecuencia_conductores(p_datos OUT SYS_REFCURSOR);
  PROCEDURE sp_mantenciones_vencidas(p_datos OUT SYS_REFCURSOR);
END pkg_reportes;
/

SHOW ERRORS

CREATE OR REPLACE PACKAGE BODY pkg_reportes IS

  FUNCTION fn_total_recorridos RETURN NUMBER IS
    v_total NUMBER;
  BEGIN
    SELECT COUNT(*) INTO v_total FROM registro_recorrido_bus;
    RETURN v_total;
  END fn_total_recorridos;

  -- Cursor explícito (OPEN, FETCH, CLOSE) que llena un VARRAY de RECORD.
  FUNCTION fn_ranking_conductores RETURN t_ranking IS
    CURSOR c_conductores IS
      SELECT c.rut, c.nombres || ' ' || c.apellido_paterno, COUNT(*)
        FROM registro_recorrido_bus r
        JOIN datos_conductor c ON c.rut = r.datos_conductor_rut
       GROUP BY c.rut, c.nombres, c.apellido_paterno
       ORDER BY COUNT(*) DESC, c.nombres, c.apellido_paterno, c.rut;
    v_fila    t_conductor;
    v_ranking t_ranking := t_ranking();
  BEGIN
    OPEN c_conductores;
    LOOP
      FETCH c_conductores INTO v_fila;
      EXIT WHEN c_conductores%NOTFOUND OR v_ranking.COUNT = v_ranking.LIMIT;
      v_ranking.EXTEND;
      v_ranking(v_ranking.COUNT) := v_fila;
    END LOOP;
    CLOSE c_conductores;
    RETURN v_ranking;
  END fn_ranking_conductores;

  PROCEDURE sp_mostrar_ranking IS
    v_ranking t_ranking;
    v_total   NUMBER := fn_total_recorridos;
  BEGIN
    IF v_total = 0 THEN
      RAISE e_sin_recorridos;
    END IF;

    v_ranking := fn_ranking_conductores;
    DBMS_OUTPUT.PUT_LINE('Recorridos registrados: ' || v_total);
    FOR i IN 1 .. v_ranking.COUNT LOOP
      DBMS_OUTPUT.PUT_LINE(i || '. ' || RPAD(v_ranking(i).nombre, 22) || v_ranking(i).viajes || ' viajes');
    END LOOP;
  EXCEPTION
    WHEN e_sin_recorridos THEN
      RAISE_APPLICATION_ERROR(-20010, 'Todavia no hay recorridos registrados.');
  END sp_mostrar_ranking;

  -- Bucles anidados: por cada empresa, un segundo cursor recorre sus buses.
  PROCEDURE sp_flota_por_empresa IS
    CURSOR c_empresas IS
      SELECT id, nombre_empresa FROM empresa ORDER BY nombre_empresa;
    CURSOR c_buses(p_empresa_id empresa.id%TYPE) IS
      SELECT b.patente, f.fecha_vencimiento,
             (SELECT COUNT(*) FROM registro_recorrido_bus r WHERE r.bus_patente = b.patente) AS viajes
        FROM bus b
        JOIN ficha_mantenimiento f ON f.id = b.ficha_mantenimiento_id
       WHERE b.empresa_id = p_empresa_id
       ORDER BY b.patente;
    v_buses PLS_INTEGER;
  BEGIN
    FOR v_empresa IN c_empresas LOOP
      DBMS_OUTPUT.PUT_LINE(v_empresa.nombre_empresa);
      v_buses := 0;
      FOR v_bus IN c_buses(v_empresa.id) LOOP
        v_buses := v_buses + 1;
        DBMS_OUTPUT.PUT_LINE('- ' || v_bus.patente || ' | ' || v_bus.viajes || ' viajes | mantencion hasta '
                             || TO_CHAR(v_bus.fecha_vencimiento, 'DD-MM-YYYY'));
      END LOOP;
      IF v_buses = 0 THEN
        DBMS_OUTPUT.PUT_LINE('- Sin buses');
      END IF;
    END LOOP;
  END sp_flota_por_empresa;

  -- Incluye a los conductores que todavía no tienen viajes.
  PROCEDURE sp_frecuencia_conductores(p_datos OUT SYS_REFCURSOR) IS
  BEGIN
    OPEN p_datos FOR
      SELECT c.rut AS "rut",
             c.nombres || ' ' || c.apellido_paterno AS "nombre",
             COUNT(r.id) AS "viajes",
             TO_CHAR(MAX(r.fecha_recorrido), 'YYYY-MM-DD') AS "ultimoViaje"
        FROM datos_conductor c
        LEFT JOIN registro_recorrido_bus r ON r.datos_conductor_rut = c.rut
       GROUP BY c.rut, c.nombres, c.apellido_paterno
       ORDER BY COUNT(r.id) DESC, c.nombres, c.apellido_paterno, c.rut;
  END sp_frecuencia_conductores;

  PROCEDURE sp_mantenciones_vencidas(p_datos OUT SYS_REFCURSOR) IS
  BEGIN
    OPEN p_datos FOR
      SELECT b.patente AS "patente",
             TO_CHAR(f.fecha_revision, 'YYYY-MM-DD') AS "ultimaMantencion",
             TRUNC(SYSDATE) - TRUNC(f.fecha_vencimiento) AS "diasVencida"
        FROM bus b
        JOIN ficha_mantenimiento f ON f.id = b.ficha_mantenimiento_id
       WHERE f.fecha_vencimiento < TRUNC(SYSDATE)
       ORDER BY f.fecha_vencimiento;
  END sp_mantenciones_vencidas;

END pkg_reportes;
/

SHOW ERRORS
