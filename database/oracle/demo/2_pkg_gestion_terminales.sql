-- =====================================================================
-- DEMO 2 · Pruebas T1 a T10 de la Parcial 2: package y triggers
-- Conductor 10101010-1, bus HJKL10, horarios 97 = 08:00, 99 = 08:10, 101 = 08:20.
-- "ESPERADO" indica un error provocado a propósito. Todo se deshace con ROLLBACK.
-- Ejecutar completo con F5: las pruebas dependen unas de otras.
-- =====================================================================
SET SERVEROUTPUT ON
SET AUTOCOMMIT OFF

PROMPT === T1: funcion SIN parametros. Esperado: 0 con los datos de ejemplo
SELECT pkg_gestion_terminales.fn_contar_mantenciones_vencidas AS vencidas FROM dual;

PROMPT === T2: funcion CON parametros usada desde SQL. Esperado: 1 para cada bus
SELECT Patente, pkg_gestion_terminales.fn_validar_mantencion_bus(Patente) AS apto
  FROM Bus FETCH FIRST 5 ROWS ONLY;

PROMPT === T3: registro valido. Esperado: mensaje OK
BEGIN
    pkg_gestion_terminales.sp_registrar_salida_bus(9001, DATE '2026-12-01', '10101010-1', 'HJKL10', 1, 1, 2, 97, 99);
END;
/

PROMPT === T4: mismo bus, misma fecha y mismo horario que T3. Esperado: ORA-20003 (trigger compuesto)
BEGIN
    pkg_gestion_terminales.sp_registrar_salida_bus(9002, DATE '2026-12-01', '10101010-1', 'HJKL10', 1, 1, 2, 97, 99);
EXCEPTION WHEN OTHERS THEN DBMS_OUTPUT.PUT_LINE('ESPERADO -> ' || SQLERRM);
END;
/

PROMPT === T5: horas invertidas por INSERT directo. Esperado: ORA-20002 (trigger de fila)
BEGIN
    INSERT INTO Registro_Recorrido_Bus (ID, Hora_Ejecucion_Entrada, Hora_Ejecucion_Salida, Fecha_Recorrido,
        Datos_Conductor_RUT, Carril_Entrada_ID, Carril_Salida_ID, Recorridos_ID, Horario_Entrada_ID, Horario_Salida_ID, Bus_Patente)
    VALUES (9003, DATE '2026-12-02' + 8/24, DATE '2026-12-02' + 7/24, DATE '2026-12-02',
        '10101010-1', 1, 2, 1, 97, 99, 'HJKL10');
EXCEPTION WHEN OTHERS THEN DBMS_OUTPUT.PUT_LINE('ESPERADO -> ' || SQLERRM);
END;
/

PROMPT === T10: horario fuera de operacion (slot 1 = 00:00). Esperado: ORA-20004 (RN-006)
BEGIN
    INSERT INTO Registro_Recorrido_Bus (ID, Hora_Ejecucion_Entrada, Hora_Ejecucion_Salida, Fecha_Recorrido,
        Datos_Conductor_RUT, Carril_Entrada_ID, Carril_Salida_ID, Recorridos_ID, Horario_Entrada_ID, Horario_Salida_ID, Bus_Patente)
    VALUES (9006, DATE '2026-12-05' + 1/24, DATE '2026-12-05' + 2/24, DATE '2026-12-05',
        '10101010-1', 1, 2, 1, 13, 25, 'HJKL10');
EXCEPTION WHEN OTHERS THEN DBMS_OUTPUT.PUT_LINE('ESPERADO -> ' || SQLERRM);
END;
/

PROMPT === T6: licencia inactiva. Esperado: ORA-20001
BEGIN
    UPDATE Licencias_Conductor SET estaActiva = 0
     WHERE ID = (SELECT Licencias_Conductor_ID FROM Datos_Conductor WHERE RUT = '10101010-1');
    pkg_gestion_terminales.sp_registrar_salida_bus(9004, DATE '2026-12-03', '10101010-1', 'HJKL10', 1, 1, 2, 101, 103);
EXCEPTION WHEN OTHERS THEN DBMS_OUTPUT.PUT_LINE('ESPERADO -> ' || SQLERRM);
END;
/
ROLLBACK;

PROMPT === T7: mantencion vencida + reporte masivo. Esperado: ORA-20002 y la patente en el reporte
BEGIN
    UPDATE Ficha_Mantenimiento SET Fecha_Vencimiento = TRUNC(SYSDATE) - 1
     WHERE ID = (SELECT Ficha_Mantenimiento_ID FROM Bus WHERE Patente = 'HJKL10');
    BEGIN
        pkg_gestion_terminales.sp_registrar_salida_bus(9005, DATE '2026-12-04', '10101010-1', 'HJKL10', 1, 1, 2, 101, 103);
    EXCEPTION WHEN OTHERS THEN DBMS_OUTPUT.PUT_LINE('ESPERADO -> ' || SQLERRM);
    END;
    pkg_gestion_terminales.sp_reporte_mantenciones_vencidas;
END;
/
ROLLBACK;

PROMPT === T8: fila vs sentencia. Se insertan 3 filas y se actualizan con UN solo UPDATE
INSERT INTO Registro_Recorrido_Bus (ID, Hora_Ejecucion_Entrada, Hora_Ejecucion_Salida, Fecha_Recorrido,
    Datos_Conductor_RUT, Carril_Entrada_ID, Carril_Salida_ID, Recorridos_ID, Horario_Entrada_ID, Horario_Salida_ID, Bus_Patente)
SELECT 9100 + LEVEL, DATE '2026-12-10' + LEVEL + 8/24, DATE '2026-12-10' + LEVEL + 9/24, DATE '2026-12-10' + LEVEL,
       '10101010-1', 1, 2, 1, 97, 99, 'HJKL10'
  FROM dual CONNECT BY LEVEL <= 3;
DELETE FROM Bitacora_Registro;
UPDATE Registro_Recorrido_Bus SET Carril_Salida_ID = 3 WHERE ID BETWEEN 9101 AND 9103;
SELECT Operacion, COUNT(*) AS veces_disparado FROM Bitacora_Registro GROUP BY Operacion;
-- Esperado: el UPDATE afecto 3 filas (trigger de fila/compuesto procesa 3),
-- pero la bitacora registra UPDATE = 1 vez (trigger de sentencia).
-- Nota: el INSERT ... SELECT multifila tampoco produce ORA-04091 gracias al trigger compuesto.

PROMPT === T9: acceso privado. Esperado: PLS-00302 (no esta declarado en la especificacion)
BEGIN
    EXECUTE IMMEDIATE 'BEGIN DBMS_OUTPUT.PUT_LINE(pkg_gestion_terminales.fn_licencia_valida(''10101010-1'')); END;';
EXCEPTION WHEN OTHERS THEN DBMS_OUTPUT.PUT_LINE('ESPERADO -> ' || SQLERRM);
END;
/
ROLLBACK;
